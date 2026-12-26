"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./ink-fluid.module.css";

export type InkFluidQuality = "low" | "medium" | "high";

export interface InkFluidProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Content drawn above the ink, such as a hero heading and actions. */
  children?: React.ReactNode;
  /** How dark the ink gets, from 0 to 1. */
  intensity?: number;
  /** How much fresh ink takes --accent, from 0 to 1. */
  tint?: number;
  /** How hard the pointer stirs, from 0 to 1. */
  force?: number;
  /** A slow stir while nobody interacts, starting 1.2s after the last pointer move. */
  ambient?: boolean;
  /** Lets the pointer stir the ink. */
  interactive?: boolean;
  /** Simulation density and canvas resolution. */
  quality?: InkFluidQuality;
  className?: string;
  style?: React.CSSProperties;
}

type Program = {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
};

type Framebuffer = {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
};

type DoubleFramebuffer = {
  read: Framebuffer;
  write: Framebuffer;
  width: number;
  height: number;
  swap: () => void;
};

type ShaderName =
  | "splat"
  | "advect"
  | "divergence"
  | "curl"
  | "vorticity"
  | "pressure"
  | "gradient"
  | "scale"
  | "display";

type FluidConfig = {
  intensity: number;
  tint: number;
  force: number;
  ambient: boolean;
  interactive: boolean;
  reduced: boolean;
};

type FluidState = {
  gl: WebGL2RenderingContext;
  programs: Record<ShaderName, Program>;
  buffer: WebGLBuffer;
  velocity: DoubleFramebuffer;
  dye: DoubleFramebuffer;
  pressure: DoubleFramebuffer;
  divergence: Framebuffer;
  curl: Framebuffer;
  width: number;
  height: number;
  inkColor: [number, number, number];
  accentColor: [number, number, number];
  dark: boolean;
  pointer: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    moved: boolean;
    last: number;
    has: boolean;
  };
  ambientSeed: number;
  phase: number;
};

const SIM_RESOLUTION: Record<InkFluidQuality, number> = {
  low: 96,
  medium: 128,
  high: 192,
};

const DYE_RESOLUTION: Record<InkFluidQuality, number> = {
  low: 256,
  medium: 512,
  high: 768,
};

const vertexSource = `#version 300 es
in vec2 aPos;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const fragmentHeader = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`;

const shaderSources: Record<ShaderName, string> = {
  splat: `${fragmentHeader}
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;
void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  vec3 value = exp(-dot(p, p) / uRadius) * uColor;
  outColor = vec4(texture(uTarget, vUv).xyz + value, 1.0);
}`,
  advect: `${fragmentHeader}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uVelTexel;
uniform float uDt;
uniform float uDissipation;
uniform float uTintFade;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uVelTexel;
  vec4 value = texture(uSource, coord) / (1.0 + uDissipation * uDt);
  float moved = value.g * uTintFade * uDt;
  outColor = vec4(value.r + moved * 0.85, value.g - moved, value.b, value.a);
}`,
  divergence: `${fragmentHeader}
uniform sampler2D uVelocity;
void main() {
  float left = texture(uVelocity, vL).x;
  float right = texture(uVelocity, vR).x;
  float top = texture(uVelocity, vT).y;
  float bottom = texture(uVelocity, vB).y;
  vec2 center = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) left = -center.x;
  if (vR.x > 1.0) right = -center.x;
  if (vT.y > 1.0) top = -center.y;
  if (vB.y < 0.0) bottom = -center.y;
  outColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}`,
  curl: `${fragmentHeader}
uniform sampler2D uVelocity;
void main() {
  outColor = vec4(
    0.5 * (
      texture(uVelocity, vR).y - texture(uVelocity, vL).y -
      texture(uVelocity, vT).x + texture(uVelocity, vB).x
    ),
    0.0,
    0.0,
    1.0
  );
}`,
  vorticity: `${fragmentHeader}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;
void main() {
  float left = texture(uCurl, vL).x;
  float right = texture(uCurl, vR).x;
  float top = texture(uCurl, vT).x;
  float bottom = texture(uCurl, vB).x;
  float center = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(top) - abs(bottom), abs(right) - abs(left));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * center;
  force.y *= -1.0;
  vec2 velocity = texture(uVelocity, vUv).xy + force * uDt;
  outColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: `${fragmentHeader}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  outColor = vec4(
    (left + right + bottom + top - texture(uDivergence, vUv).x) * 0.25,
    0.0,
    0.0,
    1.0
  );
}`,
  gradient: `${fragmentHeader}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  outColor = vec4(
    texture(uVelocity, vUv).xy - vec2(right - left, top - bottom),
    0.0,
    1.0
  );
}`,
  scale: `${fragmentHeader}
uniform sampler2D uTexture;
uniform float uValue;
void main() {
  outColor = uValue * texture(uTexture, vUv);
}`,
  display: `${fragmentHeader}
uniform sampler2D uDye;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uStrength;
uniform float uShade;
uniform vec2 uRes;
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
void main() {
  vec3 dye = texture(uDye, vUv).rgb;
  float left = dot(texture(uDye, vL).rg, vec2(1.0));
  float right = dot(texture(uDye, vR).rg, vec2(1.0));
  float top = dot(texture(uDye, vT).rg, vec2(1.0));
  float bottom = dot(texture(uDye, vB).rg, vec2(1.0));
  vec3 normal = normalize(vec3(right - left, top - bottom, 0.35));
  float light = clamp(dot(normal, normalize(vec3(-0.4, 0.5, 0.75))), 0.0, 1.0);
  float neutral = (1.0 - exp(-max(dye.r, 0.0) * 1.3)) * uStrength;
  float accent = min(1.0, (1.0 - exp(-max(dye.g, 0.0) * 1.3)) * uStrength * 1.8);
  float alpha = clamp(neutral + accent * (1.0 - neutral), 0.0, 1.0);
  vec3 color = (uInk * neutral + uAccent * accent) / max(neutral + accent, 0.0001);
  color = mix(color, color * (0.82 + 0.3 * light), uShade);
  alpha += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  alpha = clamp(alpha, 0.0, 1.0);
  outColor = vec4(color * alpha, alpha);
}`,
};

function compileProgram(gl: WebGL2RenderingContext, fragment: string): Program {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Unable to create shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Unable to compile shader");
    }
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error("Unable to create program");
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const pixel = compile(gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, pixel);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(pixel);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Unable to link program");
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform: (name) => {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
      return uniforms.get(name) ?? null;
    },
  };
}

function createFramebuffer(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  internalFormat: number,
  format: number,
): Framebuffer {
  const texture = gl.createTexture();
  if (!texture) throw new Error("Unable to create texture");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, gl.HALF_FLOAT, null);
  const framebuffer = gl.createFramebuffer();
  if (!framebuffer) throw new Error("Unable to create framebuffer");
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { texture, framebuffer, width, height };
}

function createDoubleFramebuffer(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  internalFormat: number,
  format: number,
): DoubleFramebuffer {
  const result: DoubleFramebuffer = {
    read: createFramebuffer(gl, width, height, internalFormat, format),
    write: createFramebuffer(gl, width, height, internalFormat, format),
    width,
    height,
    swap: () => undefined,
  };
  result.swap = () => {
    const previous = result.read;
    result.read = result.write;
    result.write = previous;
  };
  return result;
}

function disposeFramebuffer(gl: WebGL2RenderingContext, target: Framebuffer) {
  gl.deleteTexture(target.texture);
  gl.deleteFramebuffer(target.framebuffer);
}

function disposeDoubleFramebuffer(gl: WebGL2RenderingContext, target: DoubleFramebuffer) {
  disposeFramebuffer(gl, target.read);
  disposeFramebuffer(gl, target.write);
}

function colorToRgb(root: HTMLElement, property: string, fallback: [number, number, number]) {
  if (typeof document === "undefined") return fallback;
  const color = getComputedStyle(root).getPropertyValue(property).trim();
  if (!color) return fallback;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return fallback;
  context.fillStyle = "#000";
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const data = context.getImageData(0, 0, 1, 1).data;
  return [data[0] / 255, data[1] / 255, data[2] / 255] as [number, number, number];
}

function readColors(root: HTMLElement) {
  const computed = getComputedStyle(root);
  return {
    ink: colorToRgb(root, "--ink-color", [0.1, 0.1, 0.1]),
    accent: colorToRgb(root, "--ink-accent", [0.2, 0.2, 0.2]),
    dark: computed.getPropertyValue("--ink-dark").trim() === "1",
  };
}

function texelSize(target: Framebuffer | DoubleFramebuffer): [number, number] {
  const width = "width" in target ? target.width : 1;
  const height = "height" in target ? target.height : 1;
  return [1 / Math.max(1, width), 1 / Math.max(1, height)];
}

function blit(state: FluidState, target?: Framebuffer | null) {
  const gl = state.gl;
  gl.viewport(0, 0, target?.width ?? state.width, target?.height ?? state.height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function runProgram(state: FluidState, program: Program, texel: [number, number]) {
  const gl = state.gl;
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2's useProgram is not a React hook.
  gl.useProgram(program.program);
  gl.uniform2f(program.uniform("uTexel"), texel[0], texel[1]);
  return program;
}

function bindTexture(
  state: FluidState,
  program: Program,
  uniform: string,
  unit: number,
  target: Framebuffer,
) {
  const gl = state.gl;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, target.texture);
  gl.uniform1i(program.uniform(uniform), unit);
}

function splat(
  state: FluidState,
  x: number,
  y: number,
  dx: number,
  dy: number,
  colorR: number,
  colorG: number,
  radius: number,
) {
  const gl = state.gl;
  const program = runProgram(state, state.programs.splat, texelSize(state.velocity));
  gl.uniform1f(program.uniform("uAspect"), state.width / state.height);
  gl.uniform2f(program.uniform("uPoint"), x, y);
  gl.uniform1f(program.uniform("uRadius"), radius / 100);
  bindTexture(state, program, "uTarget", 0, state.velocity.read);
  gl.uniform3f(program.uniform("uColor"), dx, dy, 0);
  blit(state, state.velocity.write);
  state.velocity.swap();

  bindTexture(state, program, "uTarget", 0, state.dye.read);
  gl.uniform3f(program.uniform("uColor"), colorR, colorG, 0);
  blit(state, state.dye.write);
  state.dye.swap();
}

function step(state: FluidState, delta: number) {
  const gl = state.gl;
  const velocityTexel = texelSize(state.velocity);

  let program = runProgram(state, state.programs.curl, velocityTexel);
  bindTexture(state, program, "uVelocity", 0, state.velocity.read);
  blit(state, state.curl);

  program = runProgram(state, state.programs.vorticity, velocityTexel);
  bindTexture(state, program, "uVelocity", 0, state.velocity.read);
  bindTexture(state, program, "uCurl", 1, state.curl);
  gl.uniform1f(program.uniform("uCurlStrength"), 14);
  gl.uniform1f(program.uniform("uDt"), delta);
  blit(state, state.velocity.write);
  state.velocity.swap();

  program = runProgram(state, state.programs.divergence, velocityTexel);
  bindTexture(state, program, "uVelocity", 0, state.velocity.read);
  blit(state, state.divergence);

  program = runProgram(state, state.programs.scale, texelSize(state.pressure));
  bindTexture(state, program, "uTexture", 0, state.pressure.read);
  gl.uniform1f(program.uniform("uValue"), 0.8);
  blit(state, state.pressure.write);
  state.pressure.swap();

  program = runProgram(state, state.programs.pressure, texelSize(state.pressure));
  bindTexture(state, program, "uDivergence", 1, state.divergence);
  for (let iteration = 0; iteration < 20; iteration += 1) {
    bindTexture(state, program, "uPressure", 0, state.pressure.read);
    blit(state, state.pressure.write);
    state.pressure.swap();
  }

  program = runProgram(state, state.programs.gradient, velocityTexel);
  bindTexture(state, program, "uPressure", 0, state.pressure.read);
  bindTexture(state, program, "uVelocity", 1, state.velocity.read);
  blit(state, state.velocity.write);
  state.velocity.swap();

  program = runProgram(state, state.programs.advect, velocityTexel);
  gl.uniform2f(program.uniform("uVelTexel"), velocityTexel[0], velocityTexel[1]);
  gl.uniform1f(program.uniform("uDt"), delta);
  bindTexture(state, program, "uVelocity", 0, state.velocity.read);
  bindTexture(state, program, "uSource", 1, state.velocity.read);
  gl.uniform1f(program.uniform("uDissipation"), 0.3);
  gl.uniform1f(program.uniform("uTintFade"), 0);
  blit(state, state.velocity.write);
  state.velocity.swap();

  program = runProgram(state, state.programs.advect, velocityTexel);
  gl.uniform2f(program.uniform("uVelTexel"), velocityTexel[0], velocityTexel[1]);
  gl.uniform1f(program.uniform("uDt"), delta);
  bindTexture(state, program, "uVelocity", 0, state.velocity.read);
  bindTexture(state, program, "uSource", 1, state.dye.read);
  gl.uniform1f(program.uniform("uDissipation"), 1.1);
  gl.uniform1f(program.uniform("uTintFade"), 0.22);
  blit(state, state.dye.write);
  state.dye.swap();
}

function render(state: FluidState, config: FluidConfig) {
  const gl = state.gl;
  const program = runProgram(state, state.programs.display, texelSize(state.dye));
  bindTexture(state, program, "uDye", 0, state.dye.read);
  gl.uniform3f(program.uniform("uInk"), state.inkColor[0], state.inkColor[1], state.inkColor[2]);
  gl.uniform3f(
    program.uniform("uAccent"),
    state.accentColor[0],
    state.accentColor[1],
    state.accentColor[2],
  );
  gl.uniform1f(program.uniform("uStrength"), Math.min(1, config.intensity * (state.dark ? 0.44 : 0.34)));
  gl.uniform1f(program.uniform("uShade"), 0.8);
  gl.uniform2f(program.uniform("uRes"), state.width, state.height);
  blit(state);
}

function ambientSplat(state: FluidState, config: FluidConfig, now: number, delta: number) {
  const phase = (now / 1000) * 0.16 + state.ambientSeed;
  splat(
    state,
    0.5 + 0.34 * Math.sin(1.3 * phase) * Math.cos(0.7 * phase),
    0.5 + 0.28 * Math.sin(0.9 * phase + 1.7),
    60 * Math.cos(1.1 * phase) * delta * 9,
    60 * Math.sin(1.7 * phase) * delta * 9,
    2 * delta * (1 - 0.85 * config.tint),
    2 * delta * config.tint * 0.85,
    0.45,
  );
}

function seedAmbient(state: FluidState, config: FluidConfig) {
  const tint = config.tint;
  for (const side of [-1, 1]) {
    for (let index = 0; index < 8; index += 1) {
      const phase = 0.46 * index + (side < 0 ? 0.85 : -0.5);
      splat(
        state,
        0.5 + side * (0.31 - 0.16 * Math.sin(phase)),
        0.5 + 0.28 * side * Math.cos(phase),
        -(165 * side) * Math.cos(phase),
        -(165 * side) * Math.sin(phase),
        1 - tint,
        tint,
        0.36,
      );
    }
  }
}

export const InkFluid = React.forwardRef<HTMLDivElement, InkFluidProps>(
  function InkFluid(
    {
      children,
      intensity = 0.5,
      tint = 0.8,
      force = 0.5,
      ambient = true,
      interactive = true,
      quality = "medium",
      className,
      style,
      onPointerMove,
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const stateRef = React.useRef<FluidState | null>(null);
    const visible = React.useRef(true);
    const [supported, setSupported] = React.useState(true);
    const configRef = React.useRef<FluidConfig>({
      intensity,
      tint,
      force,
      ambient,
      interactive,
      reduced,
    });
    configRef.current = { intensity, tint, force, ambient, interactive, reduced };

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    React.useEffect(() => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas) return;
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      });
      if (!gl?.getExtension("EXT_color_buffer_float")) {
        setSupported(false);
        return;
      }

      let programs: Record<ShaderName, Program>;
      try {
        programs = Object.fromEntries(
          (Object.entries(shaderSources) as Array<[ShaderName, string]>).map(([name, source]) => [
            name,
            compileProgram(gl, source),
          ]),
        ) as Record<ShaderName, Program>;
      } catch {
        setSupported(false);
        return;
      }

      const buffer = gl.createBuffer();
      if (!buffer) {
        setSupported(false);
        return;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const colors = readColors(root);
      const state: FluidState = {
        gl,
        programs,
        buffer,
        velocity: createDoubleFramebuffer(gl, 1, 1, gl.RG16F, gl.RG),
        dye: createDoubleFramebuffer(gl, 1, 1, gl.RGBA16F, gl.RGBA),
        pressure: createDoubleFramebuffer(gl, 1, 1, gl.R16F, gl.RED),
        divergence: createFramebuffer(gl, 1, 1, gl.R16F, gl.RED),
        curl: createFramebuffer(gl, 1, 1, gl.R16F, gl.RED),
        width: 1,
        height: 1,
        inkColor: colors.ink,
        accentColor: colors.accent,
        dark: colors.dark,
        pointer: { x: 0, y: 0, dx: 0, dy: 0, moved: false, last: 0, has: false },
        ambientSeed: Math.random() * 100,
        phase: 0,
      };
      stateRef.current = state;

      const resize = () => {
        const rect = root.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = Math.max(1, Math.round(rect.width * dpr));
        const height = Math.max(1, Math.round(rect.height * dpr));
        if (width === state.width && height === state.height) return;
        state.width = width;
        state.height = height;
        canvas.width = width;
        canvas.height = height;
        const aspect = width / Math.max(1, height);
        const simBase = SIM_RESOLUTION[quality];
        const dyeBase = DYE_RESOLUTION[quality];
        const fitResolution = (base: number): [number, number] =>
          aspect >= 1 ? [Math.max(1, Math.round(base * aspect)), base] : [base, Math.max(1, Math.round(base / aspect))];
        const [simWidth, simHeight] = fitResolution(simBase);
        const [dyeWidth, dyeHeight] = fitResolution(dyeBase);
        disposeDoubleFramebuffer(gl, state.velocity);
        disposeDoubleFramebuffer(gl, state.dye);
        disposeDoubleFramebuffer(gl, state.pressure);
        disposeFramebuffer(gl, state.divergence);
        disposeFramebuffer(gl, state.curl);
        state.velocity = createDoubleFramebuffer(gl, simWidth, simHeight, gl.RG16F, gl.RG);
        state.dye = createDoubleFramebuffer(gl, dyeWidth, dyeHeight, gl.RGBA16F, gl.RGBA);
        state.pressure = createDoubleFramebuffer(gl, simWidth, simHeight, gl.R16F, gl.RED);
        state.divergence = createFramebuffer(gl, simWidth, simHeight, gl.R16F, gl.RED);
        state.curl = createFramebuffer(gl, simWidth, simHeight, gl.R16F, gl.RED);
      };

      const paintStill = () => {
        state.ambientSeed = 3.2;
        for (let index = 0; index < 140; index += 1) {
          ambientSplat(state, configRef.current, 16.7 * index * 2.4, 1 / 60);
          step(state, 1 / 60);
        }
        render(state, configRef.current);
      };

      resize();
      if (state.width <= 1 && state.height <= 1) {
        setTimeout(() => {
          resize();
          if (stateRef.current !== state) return;
          if (reduced) paintStill();
        }, 0);
      }

      if (reduced) {
        paintStill();
      } else {
        seedAmbient(state, configRef.current);
        render(state, configRef.current);
      }

      let frame = 0;
      let running = false;
      let lastTime = performance.now();
      let resizeTimer = 0;

      const tick = (now: number) => {
        frame = 0;
        if (!running || !visible.current || document.hidden) {
          running = false;
          return;
        }
        const delta = Math.min(0.033, (now - lastTime) / 1000);
        lastTime = now;
        const pointer = state.pointer;
        if (pointer.moved) {
          const distance = Math.hypot(pointer.dx, pointer.dy);
          const amount = 5200 * (0.4 + 1.2 * configRef.current.force);
          const radius = Math.min(0.32, 5 * distance);
          state.phase = (state.phase + 3 * distance) % 1;
          const currentTint = configRef.current.tint;
          splat(
            state,
            pointer.x,
            pointer.y,
            pointer.dx * amount,
            pointer.dy * amount,
            radius * (1 - currentTint),
            radius * currentTint * (0.75 + 0.25 * Math.sin(state.phase * Math.PI * 2)),
            0.22,
          );
          pointer.dx = 0;
          pointer.dy = 0;
          pointer.moved = false;
        }
        if (configRef.current.ambient && now - pointer.last > 1200) {
          ambientSplat(state, configRef.current, now, delta);
        }
        step(state, delta);
        render(state, configRef.current);
        frame = requestAnimationFrame(tick);
      };

      const start = () => {
        if (reduced || running || !visible.current || document.hidden) return;
        running = true;
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      };
      const stop = () => {
        running = false;
        cancelAnimationFrame(frame);
        frame = 0;
      };

      start();

      const stir = (event: PointerEvent) => {
        if (!configRef.current.interactive || reduced) return;
        const rect = root.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nextX = (event.clientX - rect.left) / rect.width;
        const nextY = 1 - (event.clientY - rect.top) / rect.height;
        const pointer = state.pointer;
        if (pointer.has) {
          pointer.dx += (nextX - pointer.x) * (rect.width / rect.height);
          pointer.dy += nextY - pointer.y;
        }
        pointer.x = nextX;
        pointer.y = nextY;
        pointer.has = true;
        pointer.moved = true;
        pointer.last = performance.now();
      };
      const onPointerLeave = () => {
        state.pointer.has = false;
      };
      root.addEventListener("pointermove", stir);
      root.addEventListener("pointerdown", stir);
      root.addEventListener("pointerleave", onPointerLeave);

      const onResize = () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          const previousWidth = state.width;
          const previousHeight = state.height;
          resize();
          if (previousWidth === state.width && previousHeight === state.height) return;
          if (reduced) paintStill();
          else {
            seedAmbient(state, configRef.current);
            render(state, configRef.current);
          }
        }, 120);
      };
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
      observer?.observe(root);

      const onVisibility = () => {
        visible.current = !document.hidden;
        if (visible.current) start();
        else stop();
      };
      document.addEventListener("visibilitychange", onVisibility);
      const intersection =
        typeof IntersectionObserver === "undefined"
          ? null
          : new IntersectionObserver(([entry]) => {
              visible.current = entry?.isIntersecting ?? true;
              if (visible.current) start();
              else stop();
            });
      intersection?.observe(root);

      const themeObserver = new MutationObserver(() => {
        const next = readColors(root);
        state.inkColor = next.ink;
        state.accentColor = next.accent;
        state.dark = next.dark;
        if (reduced) paintStill();
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-accent", "class"],
      });

      return () => {
        stop();
        window.clearTimeout(resizeTimer);
        observer?.disconnect();
        intersection?.disconnect();
        themeObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        root.removeEventListener("pointermove", stir);
        root.removeEventListener("pointerdown", stir);
        root.removeEventListener("pointerleave", onPointerLeave);
        disposeDoubleFramebuffer(gl, state.velocity);
        disposeDoubleFramebuffer(gl, state.dye);
        disposeDoubleFramebuffer(gl, state.pressure);
        disposeFramebuffer(gl, state.divergence);
        disposeFramebuffer(gl, state.curl);
        for (const program of Object.values(programs)) gl.deleteProgram(program.program);
        gl.deleteBuffer(buffer);
        stateRef.current = null;
      };
    }, [quality, reduced]);

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-unsupported={supported ? undefined : "true"}
        data-reduced={reduced || undefined}
        style={style}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
        {...props}
      >
        <canvas ref={canvasRef} className={styles.canvas} />
        {children ? <div className={styles.content}>{children}</div> : null}
      </div>
    );
  },
);

export default InkFluid;
