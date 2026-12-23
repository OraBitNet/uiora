/**
 * RealtimeStream 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RealtimeStream } from "../../registry/uiora/realtime-stream/realtime-stream";
import type { RealtimeStreamPoint } from "../../registry/uiora/realtime-stream/realtime-stream";
import "./chart.demo.css";

const INTERVAL = 500;

function reading(index: number, time: number): RealtimeStreamPoint {
  const phase = (index + 18) % 49;
  const baseline = 142 + 18 * Math.sin(index / 6) + 7 * Math.cos(index / 3) + 5 * Math.sin(index * 2.3);
  return {
    t: time,
    value: Math.round(baseline + (phase < 3 ? 238 + 52 * Math.cos(phase * Math.PI) : 0)),
    anomaly: index > 60 && phase === 2,
  };
}

export function CheckoutApi() {
  const titleId = React.useId();
  const [points, setPoints] = React.useState<RealtimeStreamPoint[]>([]);

  React.useEffect(() => {
    const now = Date.now();
    let index = 60;
    setPoints(Array.from({ length: index + 1 }, (_, position) =>
      reading(position, now - (index - position) * INTERVAL),
    ));
    const timer = setInterval(() => {
      index += 1;
      const next = reading(index, Date.now());
      setPoints((current) => [...current.slice(-120), next]);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="uiora-example-card uiora-example-card-realtime" aria-labelledby={titleId}>
      <div className="uiora-example-heading">
        <h3 id={titleId} className="uiora-example-title">Checkout API</h3>
        <p className="uiora-example-meta">p95 latency, simulated feed</p>
      </div>
      <RealtimeStream
        points={points}
        label="Checkout API p95 latency"
        unit="ms"
        windowMs={30000}
        interval={INTERVAL}
        emptyLabel="Waiting for data"
      />
    </section>
  );
}
