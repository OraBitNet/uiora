"use client";

import { useEffect, useRef, useState } from "react";

export type AgentTime = number | Date;

export function toTimestamp(value: AgentTime | undefined) {
  if (value === undefined) return undefined;
  return value instanceof Date ? value.getTime() : value;
}

export function formatDuration(milliseconds: number, compact = false) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (compact) {
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
    return `${seconds}s`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m ${String(seconds).padStart(2, "0")}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  }
  return `${seconds}s`;
}

export function formatClockDuration(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** A hydration-safe clock that pauses while the document is hidden. */
export function useLiveTime(active = true, interval = 1000) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const update = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    const schedule = () => {
      window.clearInterval(timer);
      if (document.visibilityState === "visible") {
        update();
        timer = window.setInterval(update, interval);
      }
    };

    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [active, interval]);

  return now;
}

interface ElapsedOptions {
  startedAt?: AgentTime;
  endedAt?: AgentTime;
  active: boolean;
  interval?: number;
  resetKey?: string | number;
}

/**
 * Measures active time across pause and resume transitions. Consumers can pass a
 * server-safe timestamp, while the visible clock starts only after hydration.
 */
export function useElapsedMs({
  startedAt,
  endedAt,
  active,
  interval = 1000,
  resetKey,
}: ElapsedOptions) {
  const [elapsed, setElapsed] = useState(0);
  const accumulated = useRef(0);
  const initialized = useRef(false);
  const lastResetKey = useRef(resetKey);
  const ended = toTimestamp(endedAt);

  useEffect(() => {
    if (lastResetKey.current !== resetKey) {
      lastResetKey.current = resetKey;
      accumulated.current = 0;
      initialized.current = false;
      setElapsed(0);
    }

    const start = toTimestamp(startedAt);

    if (!active || ended !== undefined) {
      if (!initialized.current && start !== undefined) {
        const end = ended ?? Date.now();
        accumulated.current = Math.max(0, end - start);
        initialized.current = true;
        setElapsed(accumulated.current);
      }
      return;
    }

    const segmentStart = Date.now();
    if (!initialized.current) {
      accumulated.current =
        start === undefined ? 0 : Math.max(0, segmentStart - start);
      initialized.current = true;
    }

    const update = () => {
      if (document.visibilityState === "visible") {
        setElapsed(accumulated.current + Date.now() - segmentStart);
      }
    };
    update();
    const timer = window.setInterval(update, interval);
    const onVisibility = () => {
      if (document.visibilityState === "visible") update();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      accumulated.current += Date.now() - segmentStart;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, ended, interval, resetKey, startedAt]);

  return elapsed;
}

export async function runSafely(action: () => void | Promise<void>) {
  await action();
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}
