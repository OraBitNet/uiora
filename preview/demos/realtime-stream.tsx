/**
 * RealtimeStream 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RealtimeStream } from "../../registry/uiora/realtime-stream/realtime-stream";
import type { RealtimeStreamPoint } from "../../registry/uiora/realtime-stream/realtime-stream";

const INTERVAL = 1000;

function reading(index: number): number {
  const wave = Math.sin(index / 4.2) * 28 + Math.sin(index / 11) * 18;
  const baseline = 186 + wave;
  return Math.round(index === 48 || index === 91 ? baseline + 138 : baseline);
}

function initialPoints(): RealtimeStreamPoint[] {
  const now = Date.now();
  return Array.from({ length: 72 }, (_, index) => ({
    t: now - (71 - index) * INTERVAL,
    value: reading(index),
    anomaly: index === 48,
  }));
}

export function CheckoutApi() {
  const titleId = React.useId();
  const [points, setPoints] = React.useState(initialPoints);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setPoints((current) => {
        const last = current.at(-1);
        const tick = Math.round((last?.t ?? Date.now()) / INTERVAL) + 1;
        const anomaly = tick % 37 === 0;
        return [
          ...current.slice(-95),
          {
            t: (last?.t ?? Date.now()) + INTERVAL,
            value: anomaly ? 344 : reading(tick),
            anomaly,
          },
        ];
      });
    }, 1250);
    return () => clearInterval(timer);
  }, []);

  const latest = points.at(-1);

  return (
    <section className="s-demo-card s-demo-card-realtime" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">Checkout API</h3>
          <p className="s-demo-meta">p95 latency · production</p>
        </div>
        <div className="s-demo-readout">
          <strong>{latest ? `${Math.round(latest.value)} ms` : "—"}</strong>
          <span>{latest?.anomaly ? "Spike detected" : "Within range"}</span>
        </div>
      </div>
      <RealtimeStream
        points={points}
        label="Checkout API p95 latency"
        unit="ms"
        windowMs={60000}
        interval={INTERVAL}
        height={196}
        min={80}
        max={420}
        pauseOnHover
        formatValue={(value) => `${Math.round(value)}`}
        formatTime={(timestamp) =>
          new Intl.DateTimeFormat("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }).format(timestamp)
        }
      />
    </section>
  );
}
