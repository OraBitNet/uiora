/**
 * 构建预编译预览产物
 * ---------------------------------------------------------------------------
 * 站点不再持有组件源码，预览改为加载这里产出的独立 ESM 包。每个条目生成一个
 * 包装入口，导出 `mount(root, props)` 与 `mountNamed(root, name, props)`；站点
 * 动态 import 后按导出名挂载，多导出模块（如 SwipeActionsRow）也能单独取用。
 *
 *   npm run preview:build   # 生成 public/preview/<name>.js + <name>.css + index.json
 *
 * 只构建 free 条目：Pro 的预览若需要公开，应从私有仓库单独发布到预览目录，
 * 但源码仍只经授权通道发放。
 */
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { registry, kindOf, tierOf } from "../registry/registry.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "preview");
const ENTRIES = path.join(ROOT, ".preview-entries");
const packageJson = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
const VERSION = process.env.UIORA_VERSION ?? packageJson.version;

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

function pascalCase(name) {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

const items = [];
for (const item of registry) {
  if (item.type !== "registry:ui" && item.type !== "registry:block") continue;
  if (tierOf(item) === "pro") continue;
  const tsx = item.files.find((file) => file.path.endsWith(".tsx"));
  if (!tsx) continue;
  items.push({
    name: item.name,
    kind: kindOf(item),
    entry: tsx.path,
    exportName: pascalCase(item.name),
    demo: await exists(path.join(ROOT, "preview", "demos", `${item.name}.tsx`))
      ? `preview/demos/${item.name}.tsx`
      : null,
  });
}

await rm(OUT, { recursive: true, force: true });
await rm(ENTRIES, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await mkdir(ENTRIES, { recursive: true });

// 预览包只带组件自身的 CSS，消费方还需要 foundation 的 token 才能正确显示。
await writeFile(
  path.join(OUT, "foundation.css"),
  await readFile(path.join(ROOT, "registry", "uiora", "foundation.css"), "utf8"),
);

for (const item of items) {
  const relative = path
    .relative(ENTRIES, path.join(ROOT, item.entry))
    .split(path.sep)
    .join("/");
  const demoRelative = item.demo
    ? path.relative(ENTRIES, path.join(ROOT, item.demo)).split(path.sep).join("/")
    : null;
  const source = `import { createElement } from "react";
import { createRoot } from "react-dom/client";
import * as Mod from ${JSON.stringify(relative)};
${demoRelative ? `import * as Demos from ${JSON.stringify(demoRelative)};` : ""}

/** 模块导出的名字，站点用它校验 wrapper 与产物是否对得上。 */
export const names = Object.keys(Mod);
${demoRelative ? "export const demoNames = Object.keys(Demos);" : ""}

function resolve(name) {
  if (name && Mod[name]) return Mod[name];
  return (
    Mod[${JSON.stringify(item.exportName)}] ??
    Object.values(Mod).find(
      (value) =>
        typeof value === "function" ||
        (value && typeof value === "object" && "$$typeof" in value),
    )
  );
}

/** 一个 root 一个实例，更新时复用同一个组件类型，内部状态不丢。 */
function render(root, Component, props) {
  const instance = createRoot(root);
  instance.render(createElement(Component, props));
  return {
    update(next) {
      instance.render(createElement(Component, next));
    },
    unmount() {
      instance.unmount();
    },
  };
}

/**
 * 在 root 上挂载指定导出，返回可更新/卸载的句柄。属性原样透传，站点那边
 * 传进来的回调、children、ref 都不需要序列化。
 */
export function mountNamed(root, name, props = {}) {
  const Component = resolve(name);
  if (!Component) throw new Error("Preview component not found: ${item.name}/" + name);
  return render(root, Component, props);
}

export function mount(root, props = {}) {
  const handle = mountNamed(root, ${JSON.stringify(item.exportName)}, props);
  return () => handle.unmount();
}
${
  demoRelative
    ? `
/** 演示同样是预编译产物：站点只给容器，组合与样式都留在包里。 */
export function mountDemo(root, name, props = {}) {
  const Component = Demos[name];
  if (!Component) throw new Error("Preview demo not found: ${item.name}/" + name);
  return render(root, Component, props);
}
`
    : ""
}`;
  await writeFile(path.join(ENTRIES, `${item.name}.tsx`), source);
}

const result = await build({
  entryPoints: items.map((item) => ({
    in: path.join(ENTRIES, `${item.name}.tsx`),
    out: item.name,
  })),
  outdir: OUT,
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: "es2022",
  jsx: "automatic",
  loader: {
    ".css": "local-css",
    ".woff": "file",
    ".woff2": "file",
    ".png": "file",
    ".jpg": "file",
    ".jpeg": "file",
    ".gif": "file",
    ".webp": "file",
    ".svg": "file",
  },
  entryNames: "[name]",
  chunkNames: "chunks/[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  metafile: true,
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});

const outputs = result.metafile.outputs;
const byEntry = new Map();
for (const [file, output] of Object.entries(outputs)) {
  if (!output.entryPoint) continue;
  const key = path.basename(output.entryPoint).replace(/\.tsx$/, "");
  byEntry.set(key, {
    file: path.relative(OUT, path.resolve(ROOT, file)).split(path.sep).join("/"),
    css: output.cssBundle
      ? [
          path
            .relative(OUT, path.resolve(ROOT, output.cssBundle))
            .split(path.sep)
            .join("/"),
        ]
      : [],
  });
}

const index = {};
const missing = [];
for (const item of items) {
  const output = byEntry.get(item.name);
  if (!output) {
    missing.push(item.name);
    continue;
  }
  index[item.name] = {
    kind: item.kind,
    entry: output.file,
    css: output.css,
    exportName: item.exportName,
    demo: Boolean(item.demo),
  };
}

await rm(ENTRIES, { recursive: true, force: true });

if (missing.length > 0) {
  throw new Error(`以下条目没有生成预览产物：${missing.join("、")}`);
}

await writeFile(
  path.join(OUT, "index.json"),
  `${JSON.stringify(
    {
      version: VERSION,
      generatedAt: new Date().toISOString(),
      count: Object.keys(index).length,
      items: index,
    },
    null,
    2,
  )}\n`,
);

console.log(`Preview built: ${Object.keys(index).length} items → public/preview (version ${VERSION})`);
