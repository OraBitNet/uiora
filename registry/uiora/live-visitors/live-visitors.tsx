"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import { LIVE_VISITORS_MAP, LIVE_VISITORS_WORLD_PATH } from "./live-visitors-world";
import styles from "./live-visitors.module.css";

export type LiveVisitorsConnection = "live" | "connecting" | "reconnecting";

export interface LivePage {
  path: string;
  visitors: number;
}

export interface LiveVisitorPing {
  id: string;
  lat: number;
  lon: number;
  kind?: "view" | "event";
}

export interface LiveVisitorEvent {
  id: string;
  label: string;
  city: string;
  country: string;
  at: number | string;
  lat?: number;
  lon?: number;
  flag?: React.ReactNode;
}

export interface LiveVisitorsSimulation {
  count: number;
  pages: LivePage[];
  visitors: LiveVisitorPing[];
  events: LiveVisitorEvent[];
}

export interface LiveVisitorsProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** Leave undefined to play the built-in simulation. Once set, only supplied data is shown. */
  count?: number;
  pages?: LivePage[];
  visitors?: LiveVisitorPing[];
  events?: LiveVisitorEvent[];
  connection?: LiveVisitorsConnection;
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  hidePause?: boolean;
  label?: (count: number) => string;
  maxPages?: number;
  maxEvents?: number;
  title?: string;
}

const defaultLabel = (count: number) =>
  count === 1 ? "person on the site now" : "people on the site now";

const PAGE_PATHS = ["/", "/pricing", "/docs", "/changelog", "/blog", "/templates", "/login"];
const CITY_POOL = [
  { city: "Berlin", country: "DE", lat: 52.52, lon: 13.4 },
  { city: "London", country: "GB", lat: 51.51, lon: -0.13 },
  { city: "New York", country: "US", lat: 40.71, lon: -74.01 },
  { city: "Tokyo", country: "JP", lat: 35.68, lon: 139.69 },
  { city: "Paris", country: "FR", lat: 48.86, lon: 2.35 },
  { city: "São Paulo", country: "BR", lat: -23.55, lon: -46.63 },
  { city: "Stockholm", country: "SE", lat: 59.33, lon: 18.07 },
  { city: "Bengaluru", country: "IN", lat: 12.97, lon: 77.59 },
] as const;
const EVENT_LABELS = ["Signed up", "Started a trial", "Upgraded to Pro", "Created a workspace"];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function liveVisitorPoint(lat: number, lon: number) {
  const safeLat = clamp(lat, -48.75, 78.75);
  const safeLon = clamp(lon, -180, 180);
  return {
    x: ((safeLon + 180) * 5) / 3,
    y: ((80.625 - safeLat) * 5) / 3,
  };
}

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  NL: "Netherlands",
  SE: "Sweden",
  CH: "Switzerland",
  JP: "Japan",
  IN: "India",
  BR: "Brazil",
};

function CountryFlag({ country }: { country: string }) {
  const code = country.trim().toUpperCase();
  const frame = (children: React.ReactNode) => (
    <svg viewBox="0 0 18 12" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
  if (code === "DE") {
    return frame(
      <>
        <rect width="18" height="4" fill="var(--foreground)" />
        <rect y="4" width="18" height="4" fill="var(--danger)" />
        <rect y="8" width="18" height="4" fill="var(--warning)" />
      </>,
    );
  }
  if (code === "GB") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--tone-sky)" />
        <path d="M0 0L18 12M18 0L0 12" stroke="var(--surface)" strokeWidth="2.8" />
        <path d="M0 0L18 12M18 0L0 12" stroke="var(--danger)" strokeWidth="1.1" />
        <path d="M9 0V12M0 6H18" stroke="var(--surface)" strokeWidth="4" />
        <path d="M9 0V12M0 6H18" stroke="var(--danger)" strokeWidth="2" />
      </>,
    );
  }
  if (code === "FR") {
    return frame(
      <>
        <rect width="6" height="12" fill="var(--tone-sky)" />
        <rect x="6" width="6" height="12" fill="var(--surface)" />
        <rect x="12" width="6" height="12" fill="var(--danger)" />
      </>,
    );
  }
  if (code === "NL") {
    return frame(
      <>
        <rect width="18" height="4" fill="var(--danger)" />
        <rect y="4" width="18" height="4" fill="var(--surface)" />
        <rect y="8" width="18" height="4" fill="var(--tone-sky)" />
      </>,
    );
  }
  if (code === "SE") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--tone-sky)" />
        <rect x="7" width="3.5" height="12" fill="var(--warning)" />
        <rect y="4.2" width="18" height="3.6" fill="var(--warning)" />
      </>,
    );
  }
  if (code === "CH") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--danger)" />
        <rect x="7.5" y="2.5" width="3" height="7" fill="var(--surface)" />
        <rect x="5.5" y="4.5" width="7" height="3" fill="var(--surface)" />
      </>,
    );
  }
  if (code === "JP") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--surface)" />
        <circle cx="9" cy="6" r="3.4" fill="var(--danger)" />
      </>,
    );
  }
  if (code === "IN") {
    return frame(
      <>
        <rect width="18" height="4" fill="var(--warning)" />
        <rect y="4" width="18" height="4" fill="var(--surface)" />
        <rect y="8" width="18" height="4" fill="var(--success)" />
        <circle cx="9" cy="6" r="1.5" fill="var(--tone-sky)" />
      </>,
    );
  }
  if (code === "BR") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--success)" />
        <path d="M9 1.2L16.4 6L9 10.8L1.6 6Z" fill="var(--warning)" />
        <circle cx="9" cy="6" r="2.3" fill="var(--tone-sky)" />
      </>,
    );
  }
  if (code === "US") {
    return frame(
      <>
        <rect width="18" height="12" fill="var(--surface)" />
        {[0, 3.4, 6.8, 10.2].map((y) => (
          <rect key={y} y={y} width="18" height="1.7" fill="var(--danger)" />
        ))}
        <rect width="7.5" height="6.2" fill="var(--tone-sky)" />
      </>,
    );
  }
  return <span className={styles.flagFallback}>{/^[A-Z]{2}$/.test(code) ? code : "??"}</span>;
}

function countryName(country: string) {
  const code = country.trim().toUpperCase();
  return COUNTRY_NAMES[code] ?? code;
}

function createSimulation(tick: number): LiveVisitorsSimulation {
  const pages = PAGE_PATHS.map((path, index) => {
    const base = [42, 31, 24, 18, 14, 11, 9][index] ?? 6;
    const drift = Math.round(Math.sin(tick * 0.37 + index * 1.7) * (2.5 + (index % 3)));
    return { path, visitors: Math.max(1, base + drift) };
  }).sort((left, right) => right.visitors - left.visitors);

  const visitors = Array.from({ length: 9 }, (_, offset): LiveVisitorPing => {
    const sequence = tick * 2 - offset;
    const place = CITY_POOL[((sequence % CITY_POOL.length) + CITY_POOL.length) % CITY_POOL.length];
    return {
      id: `arrival-${sequence}`,
      lat: place?.lat ?? 0,
      lon: place?.lon ?? 0,
      kind: sequence % 6 === 0 ? "event" : "view",
    };
  });

  const eventAges = [0, 8_000, 16_000, 21_000] as const;
  const eventBucket = Math.floor(tick / 4);
  const events = Array.from({ length: 4 }, (_, offset): LiveVisitorEvent | null => {
    const eventTick = (eventBucket + 8 - offset) * 4;
    const index = ((eventTick / 4) % CITY_POOL.length + CITY_POOL.length) % CITY_POOL.length;
    const place = CITY_POOL[index];
    const eventIndex = Math.floor(eventTick / 4) % EVENT_LABELS.length;
    if (!place) return null;
    return {
      id: `event-${eventTick}`,
      label: EVENT_LABELS[eventIndex] ?? EVENT_LABELS[0] ?? "",
      city: place.city,
      country: place.country,
      at: tick * 600 - (eventAges[offset] ?? 0),
      lat: place.lat,
      lon: place.lon,
    };
  }).filter((event): event is LiveVisitorEvent => event !== null);

  return {
    count: 128 + Math.round(Math.sin(tick * 0.21) * 5) + Math.round(Math.sin(tick * 0.07) * 3),
    pages,
    visitors,
    events,
  };
}

export function useLiveVisitorsSimulation({
  active = true,
}: {
  active?: boolean;
} = {}): LiveVisitorsSimulation {
  const [snapshot, setSnapshot] = React.useState<LiveVisitorsSimulation>(() => createSimulation(0));
  const tick = React.useRef(0);

  React.useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      tick.current += 1;
      setSnapshot(createSimulation(tick.current));
    }, 600);
    return () => window.clearInterval(timer);
  }, [active]);

  return snapshot;
}

const digitVariants = {
  enter: (direction: number) => ({ opacity: 0, y: direction > 0 ? "0.7em" : "-0.7em" }),
  center: { opacity: 1, y: "0em" },
  exit: (direction: number) => ({ opacity: 0, y: direction > 0 ? "-0.7em" : "0.7em" }),
};

function RollingNumber({ value, reduced }: { value: number; reduced: boolean }) {
  const [previous, setPrevious] = React.useState(value);
  const [direction, setDirection] = React.useState(1);
  if (value !== previous) {
    setPrevious(value);
    setDirection(value > previous ? 1 : -1);
  }
  const formatted = [...new Intl.NumberFormat("en-US").format(Math.max(0, value))];
  const characters: Array<{ character: string; key: string }> = [];
  let place = 0;
  for (let index = formatted.length - 1; index >= 0; index -= 1) {
    const character = formatted[index] ?? "";
    if (/\d/.test(character)) {
      characters.unshift({ character, key: `digit-${place}` });
      place += 1;
    } else {
      characters.unshift({ character, key: `symbol-${index}` });
    }
  }

  return (
    <span className={styles.digits} aria-hidden="true">
      {characters.map(({ character, key }) => {
        if (!/\d/.test(character)) {
          return (
            <span
              key={key}
              className={styles.symbol}
            >
              {character}
            </span>
          );
        }
        return (
          <span key={key} className={styles.digitSlot}>
            <span className={styles.digitSizer}>0</span>
            <AnimatePresence
              initial={false}
              custom={direction}
              mode="popLayout"
            >
              <motion.span
                key={`${key}-${character}`}
                className={styles.digit}
                custom={direction}
                variants={reduced ? undefined : digitVariants}
                initial={reduced ? false : "enter"}
                animate={reduced ? { opacity: 1, y: 0 } : "center"}
                exit={reduced ? { opacity: 0 } : "exit"}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...motionTokens.spring.roll, opacity: { duration: motionTokens.duration.fast } }
                }
              >
                {character}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

function PageList({
  pages,
  maxPages,
  reduced,
}: {
  pages: LivePage[];
  maxPages: number;
  reduced: boolean;
}) {
  const headingId = React.useId();
  const sorted = [...pages]
    .sort((left, right) => right.visitors - left.visitors)
    .slice(0, Math.max(0, maxPages));
  const highest = Math.max(1, ...sorted.map((page) => page.visitors));

  return (
    <section className={styles.listColumn} aria-labelledby={headingId}>
      <div className={styles.listHead}>
        <h3 id={headingId}>Top pages</h3>
        <span>Visitors</span>
      </div>
      {sorted.length === 0 ? (
        <p className={styles.empty}>No page activity yet.</p>
      ) : (
        <motion.ul
          className={styles.rows}
          layout={!reduced}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {sorted.map((page) => (
              <motion.li
                key={page.path}
                className={styles.pageRow}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
              >
                <motion.span
                  className={styles.pageBar}
                  initial={false}
                  animate={{ width: `${Math.max(4, (page.visitors / highest) * 100)}%` }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.standard] }
                  }
                />
                <span className={styles.pagePath}>{page.path}</span>
                <span className={styles.pageCount}>{page.visitors}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}

function EventList({
  events,
  maxEvents,
  now,
  reduced,
}: {
  events: LiveVisitorEvent[];
  maxEvents: number;
  now: number;
  reduced: boolean;
}) {
  const headingId = React.useId();
  const visible = events.slice(0, Math.max(0, maxEvents));
  const smallNumbers = visible
    .map((event) => event.at)
    .filter((value): value is number => typeof value === "number" && value < 1_000_000_000);
  const newestSmall = smallNumbers.length ? Math.max(...smallNumbers) : 0;

  const elapsedSeconds = (event: LiveVisitorEvent) => {
    let elapsed = 0;
    if (typeof event.at === "number") {
      if (event.at < 1_000_000_000) elapsed = Math.max(0, newestSmall - event.at) / 1000;
      else elapsed = Math.max(0, (now || event.at) - event.at) / 1000;
    } else {
      const parsed = Date.parse(event.at);
      elapsed = Number.isNaN(parsed) ? 0 : Math.max(0, (now || parsed) - parsed) / 1000;
    }
    return elapsed;
  };

  const relative = (event: LiveVisitorEvent) => {
    const elapsed = elapsedSeconds(event);
    if (elapsed < 4) return "just now";
    if (elapsed < 60) return `${Math.floor(elapsed)} seconds ago`;
    const minutes = Math.floor(elapsed / 60);
    return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  };

  const relativeShort = (event: LiveVisitorEvent) => {
    const elapsed = elapsedSeconds(event);
    if (elapsed < 4) return "now";
    if (elapsed < 60) return `${Math.floor(elapsed)}s`;
    return `${Math.floor(elapsed / 60)}m`;
  };

  return (
    <section className={styles.listColumn} aria-labelledby={headingId}>
      <div className={styles.listHead}>
        <h3 id={headingId}>Just now</h3>
        <span>Activity</span>
      </div>
      {visible.length === 0 ? (
        <p className={styles.empty}>No recent signups or upgrades.</p>
      ) : (
        <motion.ul
          className={styles.rows}
          layout={!reduced}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((event) => {
              const country = countryName(event.country);
              const time = relative(event);
              const shortTime = relativeShort(event);
              const flag = event.flag ?? <CountryFlag country={event.country} />;
              return (
                <motion.li
                  key={event.id}
                  className={styles.eventRow}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
                  aria-label={`${event.label}, ${event.city}, ${country}, ${time}`}
                >
                  <span className={styles.flag} aria-hidden="true">
                    {flag}
                  </span>
                  <span className={styles.eventCopy} aria-hidden="true">
                    <strong>{event.label}</strong>
                    <span> {event.city}</span>
                  </span>
                  <span className={styles.eventTime} aria-hidden="true">
                    {shortTime}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}

function LoadingContent() {
  return (
    <>
      <div className={styles.mapWrap} aria-hidden="true">
        <div className={styles.mapSkeleton} />
      </div>
      <div className={styles.lists}>
        <div className={styles.loadingList} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className={styles.loadingList} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </>
  );
}

export const LiveVisitors = React.forwardRef<HTMLElement, LiveVisitorsProps>(
  function LiveVisitors(
    {
      count,
      pages = [],
      visitors = [],
      events = [],
      connection = "live",
      paused: controlledPaused,
      defaultPaused = false,
      onPausedChange,
      hidePause = false,
      label = defaultLabel,
      maxPages = 4,
      maxEvents = 4,
      title = "Live visitors",
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLElement>(null);
    const [internalPaused, setInternalPaused] = React.useState(defaultPaused);
    const [visible, setVisible] = React.useState(true);
    const [clock, setClock] = React.useState(0);
    const [activeEventId, setActiveEventId] = React.useState<string | null>(null);
    const paused = controlledPaused ?? internalPaused;
    const simulated = count === undefined;
    const simulation = useLiveVisitorsSimulation({
      active: simulated && !paused && visible && connection === "live",
    });
    const suppliedSnapshot = React.useMemo<LiveVisitorsSimulation>(
      () => ({
        count: count ?? simulation.count,
        pages: simulated ? simulation.pages : pages,
        visitors: simulated ? simulation.visitors : visitors,
        events: simulated ? simulation.events : events,
      }),
      [count, events, pages, simulation, simulated, visitors],
    );
    const snapshotRef = React.useRef(suppliedSnapshot);
    snapshotRef.current = suppliedSnapshot;
    const [frozen, setFrozen] = React.useState<LiveVisitorsSimulation | null>(() =>
      paused ? suppliedSnapshot : null,
    );
    const wasPaused = React.useRef(paused);
    const snapshot = paused && frozen ? frozen : suppliedSnapshot;
    const status =
      paused ? "Paused" : connection === "connecting" ? "Connecting" : connection === "reconnecting" ? "Reconnecting" : "Live";
    const latestLocatedEvent = snapshot.events.find(
      (event) => typeof event.lat === "number" && typeof event.lon === "number",
    );
    const latestEventId = latestLocatedEvent?.id;
    const latestEventLat = latestLocatedEvent?.lat;
    const latestEventLon = latestLocatedEvent?.lon;

    React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);

    React.useEffect(() => {
      if (wasPaused.current !== paused) {
        if (paused) setFrozen(snapshotRef.current);
        else setFrozen(null);
        wasPaused.current = paused;
      }
    }, [paused]);

    React.useEffect(() => {
      if (!rootRef.current || typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
        ([entry]) => setVisible(entry?.isIntersecting ?? true),
        { threshold: 0.08 },
      );
      observer.observe(rootRef.current);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      if (paused || !visible) return;
      setClock(Date.now());
      const timer = window.setInterval(() => setClock(Date.now()), 1000);
      return () => window.clearInterval(timer);
    }, [paused, visible]);

    React.useEffect(() => {
      if (
        paused ||
        latestEventId === undefined ||
        typeof latestEventLat !== "number" ||
        typeof latestEventLon !== "number"
      ) {
        setActiveEventId(null);
        return;
      }
      setActiveEventId(latestEventId);
      const timer = window.setTimeout(() => setActiveEventId(null), 2000);
      return () => window.clearTimeout(timer);
    }, [latestEventId, latestEventLat, latestEventLon, paused]);

    const changePaused = (next: boolean) => {
      if (next) setFrozen(snapshotRef.current);
      if (controlledPaused === undefined) setInternalPaused(next);
      onPausedChange?.(next);
    };

    const activeEvent =
      activeEventId === latestLocatedEvent?.id && typeof latestLocatedEvent.lat === "number" && typeof latestLocatedEvent.lon === "number"
        ? latestLocatedEvent
        : null;

    return (
      <section
        ref={rootRef}
        className={cx(styles.frame, className)}
        style={style}
        aria-label={title}
        aria-busy={connection === "connecting" || undefined}
        data-paused={paused || undefined}
        data-connection={connection}
        data-reduced={reduced || undefined}
        {...props}
      >
        <div className={styles.card}>
          <header className={styles.header}>
            <span className={styles.status} data-status={paused ? "paused" : connection}>
              <span>{status}</span>
            </span>
            <div className={styles.headerActions}>
              {simulated && <span className={styles.sampleTag}>Sample data</span>}
              {!hidePause && (
                <button
                  type="button"
                  className={styles.pauseButton}
                  aria-label={paused ? "Resume live updates" : "Pause live updates"}
                  aria-pressed={paused}
                  title={paused ? "Resume live updates" : "Pause live updates"}
                  onClick={() => changePaused(!paused)}
                >
                  {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
                </button>
              )}
            </div>
          </header>

        <div className={styles.metric}>
          {connection === "connecting" ? (
            <span className={styles.countSkeleton} aria-hidden="true" />
          ) : (
            <RollingNumber
              value={snapshot.count}
              reduced={reduced}
            />
          )}
          <p className={styles.metricLabel} aria-hidden="true">
            {connection === "connecting" ? "Connecting to live traffic" : label(snapshot.count)}
          </p>
          {connection !== "connecting" && (
            <span className={styles.srOnly}>
              {snapshot.count} {label(snapshot.count)}
            </span>
          )}
        </div>

        {connection === "connecting" ? (
          <LoadingContent />
        ) : (
          <>
            <div className={styles.mapWrap} aria-hidden="true">
              <svg
                className={styles.map}
                viewBox={LIVE_VISITORS_MAP.viewBox}
                role="presentation"
                preserveAspectRatio="xMidYMid meet"
              >
                <path
                  className={styles.land}
                  d={LIVE_VISITORS_WORLD_PATH}
                />
                <AnimatePresence initial={false}>
                  {snapshot.visitors.slice(0, 14).map((visitor) => {
                    const point = liveVisitorPoint(visitor.lat, visitor.lon);
                    const emphasis = visitor.kind === "event";
                    return (
                      <motion.g
                        key={visitor.id}
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
                      >
                        {!reduced && (
                          <motion.circle
                            className={styles.pingRing}
                            cx={point.x}
                            cy={point.y}
                            initial={{ r: 2, opacity: emphasis ? 0.72 : 0.48 }}
                            animate={{ r: emphasis ? 13 : 9, opacity: 0 }}
                            transition={{
                              duration: emphasis ? 1 : 0.9,
                              ease: [...motionTokens.ease.standard],
                            }}
                          />
                        )}
                        <circle
                          className={emphasis ? styles.eventPing : styles.viewPing}
                          cx={point.x}
                          cy={point.y}
                          r={emphasis ? 2.7 : 2}
                        />
                      </motion.g>
                    );
                  })}
                </AnimatePresence>
              </svg>
              {activeEvent && typeof activeEvent.lat === "number" && typeof activeEvent.lon === "number" && (() => {
                const point = liveVisitorPoint(activeEvent.lat, activeEvent.lon);
                return (
                  <span
                    className={styles.mapLabel}
                    style={{
                      left: `clamp(18%, ${point.x / LIVE_VISITORS_MAP.width * 100}%, 82%)`,
                      top: `max(26px, ${point.y / LIVE_VISITORS_MAP.height * 100}%)`,
                    }}
                  >
                    <span className={styles.flag}>
                      {activeEvent.flag ?? <CountryFlag country={activeEvent.country} />}
                    </span>
                    <span>{activeEvent.city}</span>
                  </span>
                );
              })()}
            </div>

            <div className={styles.lists}>
              <PageList
                pages={snapshot.pages}
                maxPages={maxPages}
                reduced={reduced}
              />
              <EventList
                events={snapshot.events}
                maxEvents={maxEvents}
                now={clock}
                reduced={reduced}
              />
            </div>
          </>
        )}

          <span className={styles.srOnly} role="status" aria-live="polite">
            {paused
              ? "Live updates paused."
              : simulated
                ? "Showing simulated traffic. Live updates running."
                : connection === "reconnecting"
                  ? "Reconnecting to live traffic."
                  : "Live updates running."}
          </span>
        </div>
      </section>
    );
  },
);
