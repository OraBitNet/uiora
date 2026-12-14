/**
 * MetricTicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { useInView } from "motion/react";
import { Button } from "../../registry/uiora/button/button";
import { MetricTicker } from "../../registry/uiora/metric-ticker/metric-ticker";
import type { TickerMetric } from "../../registry/uiora/metric-ticker/metric-ticker";

interface StreamMetric extends TickerMetric {
  start: number;
  step: number;
  drift: number;
  min: number;
  max: number;
  round: number;
}

/** 指标各自的游走范围：小步移动并四舍五入，读数变化平滑，不会整排一起跳。 */
const streamMetrics: StreamMetric[] = [
  {
    id: "mrr",
    label: "MRR",
    value: 84210,
    format: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
    delta: "percent",
    caption: "Last 24 updates, today",
    start: 84210,
    step: 420,
    drift: 0.35,
    min: 80000,
    max: 96000,
    round: 10,
  },
  {
    id: "active",
    label: "Active now",
    value: 1284,
    delta: "percent",
    caption: "Signed in users, last 24 updates",
    start: 1284,
    step: 38,
    drift: 0.1,
    min: 1050,
    max: 1600,
    round: 1,
  },
  {
    id: "trial",
    label: "Trial conversion",
    value: 0.184,
    format: { style: "percent", maximumFractionDigits: 1 },
    delta: "absolute",
    caption: "Rolling 7 days",
    start: 0.184,
    step: 0.004,
    drift: 0.05,
    min: 0.15,
    max: 0.22,
    round: 0.001,
  },
  {
    id: "p95",
    label: "API p95",
    value: 212,
    format: { style: "unit", unit: "millisecond", unitDisplay: "short" },
    delta: "absolute",
    positive: "down",
    caption: "p95 across regions",
    start: 212,
    step: 9,
    drift: 0,
    min: 168,
    max: 260,
    round: 1,
  },
  {
    id: "orders",
    label: "Orders per minute",
    value: 342,
    delta: "percent",
    caption: "Checkout, all stores",
    start: 342,
    step: 16,
    drift: 0.15,
    min: 280,
    max: 420,
    round: 1,
  },
  {
    id: "errors",
    label: "Error rate",
    value: 0.0031,
    format: { style: "percent", maximumFractionDigits: 2 },
    delta: "absolute",
    positive: "down",
    caption: "5xx responses",
    start: 0.0031,
    step: 0.0004,
    drift: -0.05,
    min: 0.0012,
    max: 0.0068,
    round: 0.0001,
  },
  {
    id: "churn",
    label: "Logo churn",
    value: 0.0184,
    format: { style: "percent", maximumFractionDigits: 2 },
    delta: "percent",
    positive: "down",
    caption: "Trailing 30 days",
    start: 0.0184,
    step: 0.0006,
    drift: -0.02,
    min: 0.012,
    max: 0.026,
    round: 0.0001,
  },
];

/** 固定种子的线性同余发生器，每次加载都得到同一段历史。 */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (1664525 * state + 0x3c6ef35f) % 0x100000000;
    return state / 0x100000000;
  };
}

/** 朝 drift 方向偏置的小步游走，限制在指标范围内并按自身精度取整。 */
function walk(
  metric: StreamMetric,
  current: number,
  drift: number,
  next: () => number,
) {
  const raw = current + (next() - 0.5 + 0.5 * drift) * 2 * metric.step;
  const clamped = Math.min(Math.max(raw, metric.min), metric.max);
  return Number((Math.round(clamped / metric.round) * metric.round).toFixed(6));
}

/** 24 点初始历史：从当前值反向走 23 步，趋势天然延续。 */
function initialMetrics(): TickerMetric[] {
  const next = seededRandom(11);
  return streamMetrics.map((metric) => {
    let current = metric.start;
    const history = [current];
    for (let index = 0; index < 23; index += 1) {
      current = walk(metric, current, -metric.drift, next);
      history.unshift(current);
    }
    return {
      id: metric.id,
      label: metric.label,
      value: history[history.length - 1],
      format: metric.format,
      delta: metric.delta,
      positive: metric.positive,
      caption: metric.caption,
      history,
    };
  });
}

const tickerMetrics = initialMetrics();

export function ProductHealth() {
  const stageRef = React.useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.2 });
  const [metrics, setMetrics] = React.useState<TickerMetric[]>(tickerMetrics);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused || !inView) return;
    const next = seededRandom(29);
    let timer = 0;
    const tick = () => {
      timer = window.setTimeout(tick, 900 + 700 * next());
      if (document.hidden) return;
      setMetrics((current) => {
        // 每轮只挑 1–3 个指标小步更新，其余保持不动。
        const count = 1 + Math.floor(3 * next());
        const chosen = new Set<number>();
        while (chosen.size < count) {
          chosen.add(Math.floor(current.length * next()));
        }
        return current.map((metric, index) => {
          if (!chosen.has(index)) return metric;
          const value = walk(streamMetrics[index], metric.value, streamMetrics[index].drift, next);
          return {
            ...metric,
            value,
            history: [...(metric.history ?? [metric.value]), value].slice(-24),
          };
        });
      });
    };
    timer = window.setTimeout(tick, 700);
    return () => window.clearTimeout(timer);
  }, [paused, inView]);

  return (
    <div ref={stageRef} className="s-cards-ticker-demo">
      <div className="s-cards-ticker-bar">
        <p className="s-cards-ticker-heading">Product health</p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play width={16} height={16} /> : <Pause width={16} height={16} />}
          {paused ? "Resume stream" : "Pause stream"}
        </Button>
      </div>
      <MetricTicker label="Product health metrics" metrics={metrics} />
    </div>
  );
}

export function ProductHealthNarrow() {
  return (
    <div className="s-cards-ticker-narrow">
      <MetricTicker
        label="Product health metrics"
        metrics={tickerMetrics.slice(0, 4)}
        overflow="marquee"
      />
    </div>
  );
}
