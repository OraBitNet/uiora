/**
 * Countdown 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import { Countdown, toEpoch } from "../../registry/uiora/countdown/countdown";

const PACIFIC = "America/Los_Angeles";

const keynoteMeta = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC,
  weekday: "short",
  month: "short",
  day: "numeric",
});

const keynoteDay = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
});

let keynoteCache: string | null = null;

function nextKeynote() {
  if (keynoteCache) return keynoteCache;
  const now = Date.now();
  for (let day = 2; day < 10; day += 1) {
    const parts = Object.fromEntries(
      keynoteDay.formatToParts(new Date(now + 86_400_000 * day)).map((part) => [part.type, part.value]),
    );
    if (parts.weekday === "Tue") {
      keynoteCache = `${parts.year}-${parts.month}-${parts.day}T10:00:00`;
      break;
    }
  }
  return keynoteCache ?? new Date(now + 432_000_000).toISOString();
}

const noSubscribe = () => () => {};

function useKeynote() {
  return React.useSyncExternalStore(noSubscribe, nextKeynote, () => null);
}

const keynoteSessions = [
  { title: "Keynote", offset: 0 },
  { title: "Design systems deep dive", offset: 54e5 },
  { title: "Live Q&A with the team", offset: 117e5 },
];

export function KeynoteCountdown() {
  const keynote = useKeynote();
  const [override, setOverride] = React.useState<number | null>(null);
  const [live, setLive] = React.useState(false);
  const base = keynote === null ? null : toEpoch(keynote, PACIFIC);
  const target = override ?? base;

  return (
    <div className="s-progress-canvas">
      <section className="s-progress-countdown-card">
        <div className="s-progress-countdown-head">
          <h3 className="s-progress-countdown-title">Fieldwork 2.0 keynote</h3>
          <p className="s-progress-countdown-meta">
            {base === null
              ? "\u00a0"
              : `${keynoteMeta.format(new Date(base))} · 10:00 AM PT · Streamed online`}
          </p>
        </div>
        <div className="s-progress-countdown-hero">
          {target !== null && (
            <Countdown
              target={target}
              label="Keynote starts in"
              completeLabel="Live now"
              onComplete={() => setLive(true)}
            />
          )}
        </div>
        <ul className="s-progress-sessions">
          {keynoteSessions.map((session) => (
            <li key={session.title} className="s-progress-session">
              <span className="s-progress-session-title">{session.title}</span>
              {target !== null && (
                <Countdown
                  variant="compact"
                  target={target + session.offset}
                  label={`${session.title} starts in`}
                  completeLabel="Live"
                />
              )}
            </li>
          ))}
        </ul>
        <div className="s-progress-countdown-actions">
          <p className="s-progress-sr-only" aria-live="polite">
            {live ? "The keynote is live." : override !== null ? "Schedule moved ten seconds ahead" : ""}
          </p>
          {override === null ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setOverride(Date.now() + 10_500);
                setLive(false);
              }}
            >
              Skip to final 10 seconds
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setOverride(null);
                setLive(false);
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
