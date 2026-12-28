"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Plus, RotateCcw, X } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./orbit-logos.module.css";

export interface OrbitLogo {
  id?: string;
  name: string;
  icon: string | React.ReactNode;
  color?: string;
  category?: string;
  description?: string;
  connected?: boolean;
  href?: string;
}

export interface OrbitLogosProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  logos: OrbitLogo[];
  center?: React.ReactNode;
  onSelect?: (logo: OrbitLogo | null, index: number) => void;
  onConnect?: (logo: OrbitLogo, index: number) => void | Promise<unknown>;
  defaultSelected?: string | null;
  selected?: string | null;
  speed?: number;
  paused?: boolean;
  allLabel?: string;
  label?: string;
}

type ConnectionState = "idle" | "connecting" | "failed";

const keyOf = (logo: OrbitLogo) => logo.id ?? logo.name;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function useMediaQuery(query: string, fallback = false) {
  return React.useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return Boolean(value && typeof (value as PromiseLike<unknown>).then === "function");
}

function LogoMark({ logo }: { logo: OrbitLogo }) {
  if (typeof logo.icon === "string") {
    if (/^(?:https?:|data:|\/)/.test(logo.icon)) {
      return <img src={logo.icon} alt="" draggable={false} />;
    }
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className={styles.pathIcon} d={logo.icon} />
      </svg>
    );
  }
  return <>{logo.icon}</>;
}

export const OrbitLogos = React.forwardRef<HTMLDivElement, OrbitLogosProps>(function OrbitLogos(
  {
    logos,
    center,
    onSelect,
    onConnect,
    defaultSelected = null,
    selected: controlledSelected,
    speed = 1,
    paused = false,
    allLabel = "All",
    label = "Integrations",
    className,
    style,
    ...props
  },
  ref,
) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const rootRef = React.useRef<HTMLDivElement>(null);
  const detailRef = React.useRef<HTMLElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);
  const outerRef = React.useRef<HTMLDivElement>(null);
  const buttonsRef = React.useRef<Array<HTMLButtonElement | null>>([]);
  const previousSelectedRef = React.useRef<string | null>(null);
  const visibleRef = React.useRef(true);
  const attemptRef = React.useRef(0);
  const rotationRef = React.useRef([0, 0]);
  const velocityRef = React.useRef([360 / 64, -360 / 88]);
  const [ownSelected, setOwnSelected] = React.useState<string | null>(defaultSelected);
  const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = React.useState(0);
  const [hovered, setHovered] = React.useState(false);
  const [focusWithin, setFocusWithin] = React.useState(false);
  const [connectionState, setConnectionState] = React.useState<ConnectionState>("idle");
  const [announcement, setAnnouncement] = React.useState("");
  const [containerWidth, setContainerWidth] = React.useState(0);
  const [connectedKeys, setConnectedKeys] = React.useState(
    () => new Set(logos.filter((logo) => logo.connected).map(keyOf)),
  );
  const selectedKey = controlledSelected === undefined ? ownSelected : controlledSelected;
  const selectedIndex = React.useMemo(
    () => logos.findIndex((logo) => keyOf(logo) === selectedKey),
    [logos, selectedKey],
  );
  const selectedLogo = selectedIndex >= 0 ? logos[selectedIndex] : null;
  const categories = React.useMemo(
    () => Array.from(new Set(logos.map((logo) => logo.category).filter(Boolean) as string[])),
    [logos],
  );
  const filteredIndices = React.useMemo(
    () =>
      logos
        .map((logo, index) => ({ logo, index }))
        .filter(({ logo }) => !activeCategory || logo.category === activeCategory)
        .map(({ index }) => index),
    [activeCategory, logos],
  );
  const innerCount =
    logos.length <= 5
      ? logos.length
      : Math.max(3, Math.min(logos.length - 1, Math.round(logos.length * 0.36)));
  const layoutMode = containerWidth >= 680 ? "wide" : "stacked";
  const orbitSize = Math.min(460, layoutMode === "wide" ? (containerWidth - 36) / 2 : containerWidth || 460);
  const parkAngle = layoutMode === "wide" ? 90 : 180;
  const connectorAngle = parkAngle - 90;

  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  React.useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = () => setContainerWidth(node.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!filteredIndices.includes(focusedIndex)) {
      setFocusedIndex(filteredIndices[0] ?? 0);
    }
  }, [focusedIndex, filteredIndices]);

  React.useEffect(() => {
    setConnectionState("idle");
    attemptRef.current += 1;
  }, [selectedIndex]);

  React.useEffect(
    () => () => {
      attemptRef.current += 1;
    },
    [],
  );

  React.useLayoutEffect(() => {
    const previous = previousSelectedRef.current;
    previousSelectedRef.current = selectedKey;
    if (!selectedLogo || selectedIndex < 0 || reduced || previous !== null) return;
    const detail = detailRef.current;
    const chip = buttonsRef.current[selectedIndex];
    if (!detail || !chip || typeof detail.animate !== "function") return;
    const detailRect = detail.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const originX = chipRect.left + chipRect.width / 2 - detailRect.left;
    const originY = chipRect.top + chipRect.height / 2 - detailRect.top;
    const radius = Math.max(22, chipRect.width / 2);
    detail.animate(
      [
        {
          clipPath: `circle(${radius}px at ${originX}px ${originY}px)`,
          borderRadius: "50%",
          transform: "scale(0.94)",
          opacity: 0.72,
        },
        {
          clipPath: `circle(150% at ${originX}px ${originY}px)`,
          borderRadius: "22px",
          transform: "scale(1)",
          opacity: 1,
        },
      ],
      {
        duration: 360,
        easing: "linear(0, 0.22 20%, 0.64 48%, 0.9 72%, 1)",
      },
    );
  }, [reduced, selectedIndex, selectedKey, selectedLogo]);

  React.useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const rings = [innerRef.current, outerRef.current];
    const baseAngles = logos.map((_, index) => {
      const inner = index < innerCount;
      const total = inner ? innerCount : logos.length - innerCount;
      const position = inner ? index : index - innerCount;
      return (position / Math.max(1, total)) * 360 - 90;
    });
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(50, now - previous) / 1000;
      previous = now;
      const pausedByInteraction =
        paused || reduced || hovered || focusWithin || activeCategory !== null || selectedIndex >= 0;
      const shouldSpin = !pausedByInteraction && speed > 0;

      for (let ringIndex = 0; ringIndex < 2; ringIndex += 1) {
        const node = rings[ringIndex];
        if (!node) continue;
        const nominal = ringIndex === 0 ? 360 / 64 : -360 / 88;
        const speedTarget = shouldSpin ? nominal * speed : 0;
        velocityRef.current[ringIndex] +=
          (speedTarget - velocityRef.current[ringIndex]) * Math.min(1, delta * 5.5);

        let targetRotation: number | null = null;
        if (selectedIndex >= 0 && selectedLogo) {
          const inner = selectedIndex < innerCount;
          if ((ringIndex === 0 && inner) || (ringIndex === 1 && !inner)) {
            const base = baseAngles[selectedIndex] ?? 0;
            const raw = parkAngle - base;
            const current = rotationRef.current[ringIndex];
            targetRotation = raw + Math.round((current - raw) / 360) * 360;
          }
        } else if (activeCategory !== null && focusedIndex >= 0) {
          const inner = focusedIndex < innerCount;
          if ((ringIndex === 0 && inner) || (ringIndex === 1 && !inner)) {
            const base = baseAngles[focusedIndex] ?? 0;
            const raw = parkAngle - base;
            const current = rotationRef.current[ringIndex];
            targetRotation = raw + Math.round((current - raw) / 360) * 360;
          }
        }

        if (targetRotation !== null && !reduced) {
          const difference = targetRotation - rotationRef.current[ringIndex];
          rotationRef.current[ringIndex] += difference * Math.min(1, delta * 8.5);
          velocityRef.current[ringIndex] *= 0.82;
        } else if (reduced && targetRotation !== null) {
          rotationRef.current[ringIndex] = targetRotation;
        } else if (!pausedByInteraction && !reduced && speed > 0) {
          rotationRef.current[ringIndex] += velocityRef.current[ringIndex] * delta;
        } else if (!paused && !reduced && pausedByInteraction && Math.abs(velocityRef.current[ringIndex]) > 0.01) {
          rotationRef.current[ringIndex] += velocityRef.current[ringIndex] * delta;
          velocityRef.current[ringIndex] *= Math.exp(-delta * 8);
        }

        if (visibleRef.current && !document.hidden) {
          node.style.setProperty("--rotation", `${rotationRef.current[ringIndex]}deg`);
          const start = ringIndex === 0 ? 0 : innerCount;
          const end = ringIndex === 0 ? innerCount : logos.length;
          for (let index = start; index < end; index += 1) {
            const button = buttonsRef.current[index];
            if (!button) continue;
            const radians = ((baseAngles[index] ?? 0) + rotationRef.current[ringIndex]) * (Math.PI / 180);
            const tag = Math.cos(radians) > 0 ? "above" : "below";
            if (button.dataset.tag !== tag) button.dataset.tag = tag;
          }
        }
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [
    activeCategory,
    focusedIndex,
    focusWithin,
    hovered,
    innerCount,
    logos,
    parkAngle,
    paused,
    reduced,
    selectedIndex,
    selectedLogo,
    speed,
  ]);

  const setSelection = (nextIndex: number, shouldFocus = false) => {
    const logo = nextIndex >= 0 ? logos[nextIndex] : null;
    const nextKey = logo ? keyOf(logo) : null;
    if (controlledSelected === undefined) setOwnSelected(nextKey);
    onSelect?.(logo ?? null, logo ? nextIndex : -1);
    if (nextIndex >= 0) {
      setFocusedIndex(nextIndex);
      setAnnouncement(`${logo?.name} selected.`);
      if (shouldFocus) {
        window.requestAnimationFrame(() => buttonsRef.current[nextIndex]?.focus({ preventScroll: true }));
      }
    } else {
      setAnnouncement("Selection closed.");
    }
  };

  const close = (restoreFocus = false) => {
    const closingIndex = selectedIndex;
    const detail = detailRef.current;
    const chip = closingIndex >= 0 ? buttonsRef.current[closingIndex] : null;
    if (
      detail &&
      chip &&
      !reduced &&
      typeof detail.animate === "function" &&
      typeof detail.cloneNode === "function"
    ) {
      const detailRect = detail.getBoundingClientRect();
      const chipRect = chip.getBoundingClientRect();
      const originX = chipRect.left + chipRect.width / 2 - detailRect.left;
      const originY = chipRect.top + chipRect.height / 2 - detailRect.top;
      const radius = Math.max(22, chipRect.width / 2);
      const ghost = detail.cloneNode(true) as HTMLElement;
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      ghost.style.position = "fixed";
      ghost.style.zIndex = "1200";
      ghost.style.left = `${detailRect.left}px`;
      ghost.style.top = `${detailRect.top}px`;
      ghost.style.width = `${detailRect.width}px`;
      ghost.style.height = `${detailRect.height}px`;
      ghost.style.margin = "0";
      ghost.style.pointerEvents = "none";
      ghost.style.animation = "none";
      document.body.appendChild(ghost);
      const animation = ghost.animate(
        [
          {
            clipPath: "circle(150% at 50% 50%)",
            borderRadius: "22px",
            transform: "translate(0, 0) scale(1)",
            opacity: 1,
          },
          {
            clipPath: `circle(${radius}px at ${originX}px ${originY}px)`,
            borderRadius: "50%",
            transform: `translate(${originX - detailRect.width / 2}px, ${originY - detailRect.height / 2}px) scale(0.16)`,
            opacity: 0,
          },
        ],
        {
          duration: 260,
          easing: "linear(0, 0.2 18%, 0.58 46%, 0.86 72%, 1)",
        },
      );
      void animation.finished.finally(() => ghost.remove()).catch(() => ghost.remove());
    }
    setSelection(-1);
    if (restoreFocus && closingIndex >= 0) {
      buttonsRef.current[closingIndex]?.focus({ preventScroll: true });
    }
  };

  const step = (direction: 1 | -1, moveFocus: boolean) => {
    if (filteredIndices.length === 0) return;
    const currentPosition = Math.max(0, filteredIndices.indexOf(selectedIndex >= 0 ? selectedIndex : focusedIndex));
    const nextPosition = (currentPosition + direction + filteredIndices.length) % filteredIndices.length;
    setSelection(filteredIndices[nextPosition] as number, moveFocus);
  };

  const moveLogoFocus = (position: number) => {
    if (filteredIndices.length === 0) return;
    const nextIndex = filteredIndices[clamp(position, 0, filteredIndices.length - 1)] as number;
    setFocusedIndex(nextIndex);
    buttonsRef.current[nextIndex]?.focus({ preventScroll: true });
    if (selectedIndex >= 0) setSelection(nextIndex, false);
  };

  const onLogoKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const currentPosition = Math.max(
      0,
      filteredIndices.indexOf(selectedIndex >= 0 ? selectedIndex : focusedIndex),
    );
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveLogoFocus((currentPosition + 1) % filteredIndices.length);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveLogoFocus((currentPosition - 1 + filteredIndices.length) % filteredIndices.length);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      moveLogoFocus(event.key === "Home" ? 0 : filteredIndices.length - 1);
    }
  };

  const connect = async () => {
    if (!selectedLogo || selectedIndex < 0 || connectionState === "connecting") return;
    const attempt = ++attemptRef.current;
    const key = keyOf(selectedLogo);
    setConnectionState("connecting");
    setAnnouncement(`Connecting ${selectedLogo.name}.`);
    try {
      if (onConnect) {
        const result = onConnect(selectedLogo, selectedIndex);
        if (isPromiseLike(result)) await result;
        else await new Promise((resolve) => window.setTimeout(resolve, 650));
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 650));
      }
      if (attemptRef.current !== attempt) return;
      setConnectedKeys((current) => new Set(current).add(key));
      setConnectionState("idle");
      setAnnouncement(`${selectedLogo.name} connected.`);
      window.requestAnimationFrame(() => {
        buttonsRef.current[selectedIndex]?.focus({ preventScroll: true });
      });
    } catch {
      if (attemptRef.current !== attempt) return;
      setConnectionState("failed");
      setAnnouncement(`Could not connect ${selectedLogo.name}. Try again.`);
    }
  };

  const pickCategory = (category: string | null) => {
    setActiveCategory(category);
    const nextIndices = logos
      .map((logo, index) => ({ logo, index }))
      .filter(({ logo }) => !category || logo.category === category)
      .map(({ index }) => index);
    setFocusedIndex(nextIndices[0] ?? 0);
    if (selectedLogo && category && selectedLogo.category !== category) close(false);
    setAnnouncement(`${category ?? allLabel}. ${nextIndices.length} integrations.`);
  };

  const isSelectedConnected = selectedLogo ? connectedKeys.has(keyOf(selectedLogo)) : false;
  const selectedPosition = filteredIndices.indexOf(selectedIndex);
  const hasMultipleFiltered = filteredIndices.length > 1;

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      data-layout={layoutMode}
      data-filtering={activeCategory ? true : undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocusWithin(true)}
      onKeyDownCapture={(event) => {
        if (event.key === "Escape" && selectedLogo) {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        }
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false);
      }}
      style={{ ...style, "--orbit-size": `${orbitSize}px` } as React.CSSProperties}
      {...props}
    >
      <div className={styles.categories} role="toolbar" aria-label="Filter by category">
        <button
          type="button"
          className={styles.category}
          aria-pressed={activeCategory === null}
          onClick={() => pickCategory(null)}
        >
          {allLabel}
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={styles.category}
            aria-pressed={activeCategory === category}
            onClick={() => pickCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className={styles.body}>
        <div className={styles.orbitWrap}>
          <div className={styles.orbit} role="group" aria-label={`${label} orbit`}>
            <span
              className={styles.ringGuide}
              data-active={selectedLogo && selectedIndex < innerCount ? true : undefined}
              aria-hidden="true"
            />
            <span
              className={styles.ringGuideOuter}
              data-active={selectedLogo && selectedIndex >= innerCount ? true : undefined}
              aria-hidden="true"
            />
            {selectedLogo ? (
              <span
                className={styles.connector}
                aria-hidden="true"
                style={
                  {
                    "--connector-angle": `${connectorAngle}deg`,
                    "--connector-length":
                      selectedIndex < innerCount
                        ? "var(--orbit-inner-radius)"
                        : "var(--orbit-outer-radius)",
                    "--service-color": "var(--accent-strong)",
                  } as React.CSSProperties
                }
              />
            ) : null}
            <div className={styles.center} data-active={selectedLogo ? true : undefined}>
              {center ?? (
                <span className={styles.defaultCenter} aria-hidden="true">
                  <span />
                </span>
              )}
            </div>

            <div
              ref={innerRef}
              className={cx(styles.ring, styles.innerRing)}
            >
              {logos.slice(0, innerCount).map((logo, index) => {
                const visible = filteredIndices.includes(index);
                return (
                  <button
                    key={keyOf(logo)}
                    ref={(node) => {
                      buttonsRef.current[index] = node;
                    }}
                    type="button"
                    className={styles.logo}
                    aria-label={`${logo.name}${logo.category ? `, ${logo.category}` : ""}, ${
                      connectedKeys.has(keyOf(logo)) ? "connected" : "not connected"
                    }`}
                    aria-pressed={selectedIndex === index}
                    tabIndex={visible && focusedIndex === index ? 0 : -1}
                    data-visible={visible || undefined}
                    data-selected={selectedIndex === index || undefined}
                    data-connected={connectedKeys.has(keyOf(logo)) || undefined}
                    data-matching={visible && activeCategory ? true : undefined}
                    data-focused={visible && focusedIndex === index ? true : undefined}
                    style={
                      {
                        "--base-angle": `${(index / Math.max(1, innerCount)) * 360 - 90}deg`,
                        "--orbit-radius": "var(--orbit-inner-radius)",
                        "--service-color": logo.color ?? "var(--foreground)",
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      if (selectedIndex === index) close();
                      else setSelection(index);
                    }}
                    onKeyDown={onLogoKeyDown}
                  >
                    <span className={styles.logoFace}>
                      <LogoMark logo={logo} />
                      {connectedKeys.has(keyOf(logo)) ? (
                        <span className={styles.connectedMark}>
                          <Check />
                        </span>
                      ) : null}
                    </span>
                    <span className={styles.logoLabel}>{logo.name}</span>
                  </button>
                );
              })}
            </div>

            <div ref={outerRef} className={cx(styles.ring, styles.outerRing)}>
              {logos.slice(innerCount).map((logo, position) => {
                const index = position + innerCount;
                const total = Math.max(1, logos.length - innerCount);
                const visible = filteredIndices.includes(index);
                return (
                  <button
                    key={keyOf(logo)}
                    ref={(node) => {
                      buttonsRef.current[index] = node;
                    }}
                    type="button"
                    className={styles.logo}
                    aria-label={`${logo.name}${logo.category ? `, ${logo.category}` : ""}, ${
                      connectedKeys.has(keyOf(logo)) ? "connected" : "not connected"
                    }`}
                    aria-pressed={selectedIndex === index}
                    tabIndex={visible && focusedIndex === index ? 0 : -1}
                    data-visible={visible || undefined}
                    data-selected={selectedIndex === index || undefined}
                    data-connected={connectedKeys.has(keyOf(logo)) || undefined}
                    data-matching={visible && activeCategory ? true : undefined}
                    data-focused={visible && focusedIndex === index ? true : undefined}
                    style={
                      {
                        "--base-angle": `${(position / total) * 360 - 90}deg`,
                        "--orbit-radius": "var(--orbit-outer-radius)",
                        "--service-color": logo.color ?? "var(--foreground)",
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      if (selectedIndex === index) close();
                      else setSelection(index);
                    }}
                    onKeyDown={onLogoKeyDown}
                  >
                    <span className={styles.logoFace}>
                      <LogoMark logo={logo} />
                      {connectedKeys.has(keyOf(logo)) ? (
                        <span className={styles.connectedMark}>
                          <Check />
                        </span>
                      ) : null}
                    </span>
                    <span className={styles.logoLabel}>{logo.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <section
          ref={detailRef}
          className={styles.detail}
          aria-label={`${label} details`}
          aria-live="off"
          data-idle={!selectedLogo || undefined}
        >
        {selectedLogo ? (
          <div key={selectedKey} className={styles.detailContent}>
            <div className={styles.detailHeading}>
              <span
                className={styles.detailMark}
                style={{ "--service-color": selectedLogo.color ?? "var(--foreground)" } as React.CSSProperties}
              >
                <LogoMark logo={selectedLogo} />
              </span>
              <div className={styles.detailTitle}>
                <h3>{selectedLogo.name}</h3>
                {selectedLogo.category ? <p>{selectedLogo.category}</p> : null}
              </div>
              <div className={styles.detailControls}>
                {hasMultipleFiltered ? (
                  <>
                    <button type="button" onClick={() => step(-1, true)} aria-label="Previous integration">
                      <ArrowLeft aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => step(1, true)} aria-label="Next integration">
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </>
                ) : null}
                <button type="button" onClick={() => close(true)} aria-label={`Close ${selectedLogo.name}`}>
                  <X aria-hidden="true" />
                </button>
              </div>
            </div>
            {selectedLogo.description ? (
              <p className={styles.description}>{selectedLogo.description}</p>
            ) : null}
            <div className={styles.detailFooter}>
              <div className={styles.status} data-connected={isSelectedConnected || undefined}>
                {connectionState === "connecting" ? (
                  <RotateCcw aria-hidden="true" />
                ) : isSelectedConnected ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                <span>
                  {connectionState === "connecting"
                    ? "Connecting"
                    : connectionState === "failed"
                      ? "Try again"
                      : isSelectedConnected
                        ? "Connected"
                        : "Not connected"}
                </span>
              </div>
              <div className={styles.actions}>
                {selectedLogo.href ? (
                  <a className={styles.docs} href={selectedLogo.href} target="_blank" rel="noreferrer">
                    Docs
                    <ExternalLink aria-hidden="true" />
                  </a>
                ) : null}
                {!isSelectedConnected ? (
                  <button
                    type="button"
                    className={styles.connect}
                    aria-disabled={connectionState === "connecting" ? true : undefined}
                    onClick={() => {
                      if (connectionState !== "connecting") void connect();
                    }}
                  >
                    {connectionState === "connecting"
                      ? "Connecting"
                      : connectionState === "failed"
                        ? "Try again"
                        : "Connect"}
                  </button>
                ) : null}
              </div>
            </div>
            <span className={styles.srOnly} aria-live="polite">
              {selectedPosition + 1} of {filteredIndices.length}
            </span>
          </div>
        ) : (
          <div className={styles.idle}>
            <h3>{label}</h3>
            <p>
              {logos.length} integrations, {connectedKeys.size} connected
            </p>
            <p>Choose an integration.</p>
          </div>
        )}
        </section>
      </div>
      <span className={styles.live} role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
});
