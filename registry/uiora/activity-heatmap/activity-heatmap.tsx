"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  RollingNumber,
  VisuallyHidden,
  formatCompact,
  formatNumber,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import styles from "./activity-heatmap.module.css";

export interface ActivityHeatmapDay {
  /** Calendar day as YYYY-MM-DD, oldest first. Missing days read as zero. */
  date: string;
  count: number;
}

/** Use an activity heatmap to show how a daily habit or contribution count moves across a year. */
export interface ActivityHeatmapProps {
  days: readonly ActivityHeatmapDay[];
  /** Name of the grid, such as "Contributions". */
  label: string;
  /** The time span shown above the total, such as "2025" or "Past 12 months". */
  period: string;
  unit?: { one: string; other: string };
  /** Upper bounds for levels 1 to 3. Defaults to quartiles of the busiest day. */
  thresholds?: [number, number, number];
  weekStartsOn?: 0 | 1;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  actions?: ReactNode;
  locale?: string;
  className?: string;
}

interface CivilDate {
  year: number;
  month: number;
  day: number;
}

const LABEL_WIDTH = 28;
const MONTH_HEIGHT = 18;
const GUTTER = 36;
const CELL_GAP = 2;
const MIN_CELL = 9;
const MAX_CELL = 15;
const FALLBACK_WIDTH = 720;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const parseDay = (value: string): CivilDate | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
};

/** Days since 1970-01-01, read from the calendar fields so time zones never shift a day. */
const epochOf = ({ year, month, day }: CivilDate): number => {
  const shifted = month <= 2 ? year - 1 : year;
  const era = Math.floor(shifted / 400);
  const yoe = shifted - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
};

const civilOf = (epoch: number): CivilDate => {
  const z = epoch + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const year = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  return { year: month <= 2 ? year + 1 : year, month, day };
};

const isoOf = ({ year, month, day }: CivilDate) =>
  `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const epochOfIso = (value: string) => {
  const civil = parseDay(value);
  return civil ? epochOf(civil) : null;
};

/** 0 = Sunday. */
const weekdayOf = (epoch: number) => (((epoch + 4) % 7) + 7) % 7;

const utcDate = (epoch: number) => new Date(epoch * 86400000);

export function ActivityHeatmap({
  days,
  label,
  period,
  unit = { one: "次贡献", other: "次贡献" },
  thresholds,
  weekStartsOn = 0,
  selectedDate,
  onSelectDate,
  actions,
  locale = "en-US",
  className,
}: ActivityHeatmapProps) {
  const reduce = !!useReducedMotion();
  const instructionsId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef, FALLBACK_WIDTH);
  const revealed = useInView(rootRef, { once: true, amount: 0.2 });

  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [sticky, setSticky] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const [scrollLeft, setScrollLeft] = useState(0);

  const weekStart = weekStartsOn === 1 ? 1 : 0;
  let minEpoch = Number.POSITIVE_INFINITY;
  let maxEpoch = Number.NEGATIVE_INFINITY;
  let total = 0;
  let maxCount = 0;
  const counts = new Map<number, number>();
  for (const day of days) {
    const civil = parseDay(day.date);
    if (!civil) continue;
    const epoch = epochOf(civil);
    const count = Number.isFinite(day.count) && day.count > 0 ? day.count : 0;
    minEpoch = Math.min(minEpoch, epoch);
    maxEpoch = Math.max(maxEpoch, epoch);
    total += count;
    maxCount = Math.max(maxCount, count);
    counts.set(epoch, (counts.get(epoch) ?? 0) + count);
  }
  const hasRange = minEpoch <= maxEpoch;
  const gridStart = hasRange ? minEpoch - ((weekdayOf(minEpoch) - weekStart + 7) % 7) : 0;
  const weeks = hasRange ? Math.floor((maxEpoch - gridStart) / 7) + 1 : 0;

  const bounds: [number, number, number] = thresholds
    ? ([...thresholds].sort((a, b) => a - b) as [number, number, number])
    : [
        Math.max(1, Math.ceil(maxCount * 0.25)),
        Math.max(2, Math.ceil(maxCount * 0.5)),
        Math.max(3, Math.ceil(maxCount * 0.75)),
      ];
  const levelOf = (count: number) =>
    count <= 0 ? 0 : count <= bounds[0] ? 1 : count <= bounds[1] ? 2 : 3;

  const cellSize = clamp(
    Math.floor((width - LABEL_WIDTH - Math.max(0, weeks - 1) * CELL_GAP) / Math.max(1, weeks)),
    MIN_CELL,
    MAX_CELL,
  );
  const step = cellSize + CELL_GAP;
  const gridWidth = Math.max(0, weeks * cellSize + Math.max(0, weeks - 1) * CELL_GAP);
  const compact = width > 0 && width < 440;

  const unitWord = total === 1 ? unit.one : unit.other;
  const resolvedSelected = selectedDate ?? internalSelected;
  const latestIso = hasRange ? isoOf(civilOf(maxEpoch)) : "";
  const activeDate = focusDate ?? selectedDate ?? latestIso;

  const dayFormat = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const formatDay = (epoch: number) => dayFormat.format(utcDate(epoch));
  const monthFormat = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const weekdayFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  });

  const months: { week: number; label: string }[] = [];
  let previousMonth = -1;
  for (let week = 0; week < weeks; week += 1) {
    const sample = Math.max(gridStart + week * 7, minEpoch);
    const civil = civilOf(sample);
    if (civil.month !== previousMonth) {
      months.push({ week, label: monthFormat.format(utcDate(sample)) });
      previousMonth = civil.month;
    }
  }
  const weekdayLabels = Array.from({ length: 7 }, (_, row) => {
    const weekday = (weekStart + row) % 7;
    return weekday === 1 || weekday === 3 || weekday === 5
      ? weekdayFormat.format(utcDate(epochOf({ year: 2023, month: 1, day: 1 + weekday })))
      : "";
  });

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollLeft = node.scrollWidth;
    setScrollLeft(node.scrollLeft);
  }, [weeks, cellSize]);

  const select = (date: string) => {
    if (selectedDate === undefined) setInternalSelected(date);
    onSelectDate?.(date);
  };

  const dateAtPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const node = gridRef.current;
    if (!node || !hasRange) return null;
    const rect = node.getBoundingClientRect();
    if (!rect.width) return null;
    const week = clamp(Math.floor((event.clientX - rect.left) / step), 0, weeks - 1);
    const row = clamp(Math.floor((event.clientY - rect.top) / step), 0, 6);
    const epoch = gridStart + week * 7 + row;
    if (epoch < minEpoch || epoch > maxEpoch) return null;
    return isoOf(civilOf(epoch));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!hasRange) return;
    const currentEpoch = activeDate ? (epochOfIso(activeDate) ?? maxEpoch) : maxEpoch;
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
        next = currentEpoch - 7;
        break;
      case "ArrowRight":
        next = currentEpoch + 7;
        break;
      case "ArrowUp":
        next = currentEpoch - 1;
        break;
      case "ArrowDown":
        next = currentEpoch + 1;
        break;
      case "Home":
        next = minEpoch;
        break;
      case "End":
        next = maxEpoch;
        break;
      case "Enter":
      case " ":
        if (activeDate) {
          event.preventDefault();
          select(activeDate);
          setSticky(activeDate);
          setDismissed(false);
        }
        return;
      case "Escape":
        event.preventDefault();
        setDismissed(true);
        setHovered(null);
        setSticky(null);
        return;
      default:
        return;
    }

    event.preventDefault();
    const nextDate = isoOf(civilOf(clamp(next, minEpoch, maxEpoch)));
    setFocusDate(nextDate);
    setHovered(null);
    setDismissed(false);
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${nextDate}"]`)?.focus();
  };

  const targetDate = !dismissed
    ? (hovered ?? sticky ?? (focused ? activeDate : null))
    : null;
  const targetEpoch = targetDate ? epochOfIso(targetDate) : null;
  const tooltipEpoch =
    targetEpoch !== null && hasRange && targetEpoch >= minEpoch && targetEpoch <= maxEpoch
      ? targetEpoch
      : null;
  const tooltipCount = tooltipEpoch !== null ? (counts.get(tooltipEpoch) ?? 0) : 0;
  const tooltipWeek = tooltipEpoch !== null ? Math.floor((tooltipEpoch - gridStart) / 7) : 0;
  const tooltipRow =
    tooltipEpoch !== null ? ((weekdayOf(tooltipEpoch) - weekStart + 7) % 7) : 0;
  const tooltipX = GUTTER + (tooltipWeek + 0.5) * step - scrollLeft;
  const tooltipY = MONTH_HEIGHT + CELL_GAP + (tooltipRow + 0.5) * step;

  const liveText =
    tooltipEpoch !== null
      ? `${formatDay(tooltipEpoch)}，${formatNumber(tooltipCount, locale)} ${tooltipCount === 1 ? unit.one : unit.other}`
      : `${label}，${period} 共 ${formatNumber(total, locale)} ${unitWord}`;

  return (
    <figure
      ref={rootRef}
      className={`${styles.heatmap}${className ? ` ${className}` : ""}`}
      aria-label={label}
    >
      <div className={styles.header}>
        <p className={styles.summary} data-compact={compact ? "" : undefined}>
          <span className={styles.period}>{period}</span>
          <span className={styles.total}>
            <span className={styles.totalLabel}>共</span>
            {compact ? (
              <span className={styles.totalValue}>{formatCompact(total, locale)}</span>
            ) : (
              <RollingNumber value={total} locale={locale} />
            )}
            <span className={styles.unit}>{unitWord}</span>
          </span>
        </p>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {hasRange ? (
        <>
        <div className={styles.body} style={{ "--cell-size": `${cellSize}px` } as CSSProperties}>
          <div className={styles.weekdays} aria-hidden="true">
            {weekdayLabels.map((weekdayLabel, row) => (
              <span key={row} className={styles.weekday}>
                {weekdayLabel}
              </span>
            ))}
          </div>
          <div
            className={styles.scroller}
            ref={scrollRef}
            onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
          >
            <div className={styles.content} style={{ width: gridWidth }}>
              <div className={styles.months} aria-hidden="true">
                {months.map((month) => (
                  <span
                    key={month.week}
                    className={styles.month}
                    style={{ left: month.week * step }}
                  >
                    {month.label}
                  </span>
                ))}
              </div>
              <div
                ref={gridRef}
                role="grid"
                aria-roledescription="活动热力图"
                aria-label={`${label} 网格`}
                aria-describedby={instructionsId}
                className={styles.grid}
                style={{
                  gridTemplateColumns: `repeat(${weeks}, ${cellSize}px)`,
                  gridTemplateRows: `repeat(7, ${cellSize}px)`,
                }}
                onKeyDown={handleKeyDown}
                onFocus={(event) => {
                  const date = (event.target as HTMLElement).dataset.date;
                  setFocused(true);
                  setDismissed(false);
                  if (date) setFocusDate(date);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setFocused(false);
                  }
                  setHovered(null);
                }}
                onPointerMove={(event) => {
                  setHovered(dateAtPointer(event));
                  setDismissed(false);
                  setSticky(null);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") setSticky(null);
                  setHovered(null);
                }}
                onClick={(event) => {
                  const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-date]");
                  const date = cell?.dataset.date;
                  if (!date) return;
                  select(date);
                  setSticky(date);
                  setDismissed(false);
                }}
              >
                {Array.from({ length: 7 }, (_, row) => (
                  <div role="row" key={row} className={styles.row}>
                    {Array.from({ length: weeks }, (_, week) => {
                      const epoch = gridStart + week * 7 + row;
                      if (epoch < minEpoch || epoch > maxEpoch) {
                        return (
                          <div
                            key={week}
                            role="gridcell"
                            aria-hidden="true"
                            className={styles.cell}
                            data-placeholder=""
                            style={{ gridRow: row + 1, gridColumn: week + 1 }}
                          />
                        );
                      }
                      const date = isoOf(civilOf(epoch));
                      const count = counts.get(epoch) ?? 0;
                      const level = levelOf(count);
                      return (
                        <motion.div
                          key={week}
                          role="gridcell"
                          className={styles.cell}
                          data-level={level}
                          data-dim={highlight !== null && highlight !== level ? "" : undefined}
                          data-date={date}
                          aria-label={`${formatDay(epoch)}，${formatNumber(count, locale)} ${
                            count === 1 ? unit.one : unit.other
                          }`}
                          aria-selected={resolvedSelected === date ? true : undefined}
                          tabIndex={date === activeDate ? 0 : -1}
                          style={
                            {
                              gridRow: row + 1,
                              gridColumn: week + 1,
                              "--cell-delay": `${Math.min(week * 0.006, 0.24)}s`,
                            } as CSSProperties
                          }
                          initial={reduce ? false : { opacity: 0 }}
                          animate={reduce || revealed ? { opacity: 1 } : { opacity: 0 }}
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { duration: 0.24, delay: Math.min(week * 0.006, 0.24) }
                          }
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <ChartTooltip
            x={tooltipX}
            y={tooltipY}
            visible={tooltipEpoch !== null}
            placement={tooltipRow === 0 ? "bottom" : "top"}
          >
            {tooltipEpoch !== null ? (
              <>
                <span className={styles.tipDate}>{formatDay(tooltipEpoch)}</span>
                <span className={styles.tipRow}>
                  <span className={styles.tipSwatch} data-level={levelOf(tooltipCount)} />
                  <span>
                    {formatNumber(tooltipCount, locale)}{" "}
                    {tooltipCount === 1 ? unit.one : unit.other}
                  </span>
                </span>
              </>
            ) : null}
          </ChartTooltip>
        </div>
        <div className={styles.footer}>
          <span className={styles.legendLabel}>少</span>
          <ul className={styles.legend}>
            {[0, 1, 2, 3].map((level) => (
              <li key={level}>
                <button
                  type="button"
                  className={styles.legendButton}
                  aria-pressed={highlight === level}
                  aria-label={`仅高亮 ${level} 级`}
                  onClick={() =>
                    setHighlight((current) => (current === level ? null : level))
                  }
                >
                  <span className={styles.swatch} data-level={level} />
                </button>
              </li>
            ))}
          </ul>
          <span className={styles.legendLabel}>多</span>
        </div>
        </>
      ) : (
        <p className={styles.empty}>暂无数据</p>
      )}
      <VisuallyHidden>
        <p id={instructionsId}>
          活动热力图。使用方向键按周或按天移动，Home 与 End 跳到最早或最晚的一天，Enter
          或空格选中当天，Escape 隐藏气泡。
        </p>
        <p>{`${label}：${period} 共 ${formatNumber(total, locale)} ${unitWord}。`}</p>
        <ul>
          <li>{`0 级：没有记录`}</li>
          <li>{`1 级：1 到 ${bounds[0]} ${unitWord}`}</li>
          <li>{`2 级：${bounds[0] + 1} 到 ${bounds[1]} ${unitWord}`}</li>
          <li>{`3 级：超过 ${bounds[1]} ${unitWord}`}</li>
        </ul>
      </VisuallyHidden>
      <VisuallyHidden>
        <div role="status" aria-live="polite">
          {liveText}
        </div>
      </VisuallyHidden>
    </figure>
  );
}