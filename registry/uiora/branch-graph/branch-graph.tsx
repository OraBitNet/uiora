"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Transition } from "motion/react";
import { GitMerge, GitPullRequest } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./branch-graph.module.css";

export type BranchGraphStrategy = "open" | "merge" | "rebase" | "squash";

export interface BranchGraphCommit {
  id: string;
  hash: string;
  message: string;
  body?: string;
  branch: string;
  parents?: string[];
  author?: string;
  /** Optional portrait shown in place of the author's initials. */
  authorAvatar?: string;
  time?: string;
  additions?: number;
  deletions?: number;
  files?: number;
}

export interface BranchGraphBranch {
  name: string;
  color?: string;
}

export interface BranchGraphPullRequest {
  number: number;
  title: string;
  branch: string;
}

export interface BranchGraphProps {
  /** Commits newest first. */
  commits: BranchGraphCommit[];
  /** Lanes in display order. The first branch is the merge target. */
  branches: BranchGraphBranch[];
  pullRequest?: BranchGraphPullRequest;
  strategy?: BranchGraphStrategy;
  defaultStrategy?: BranchGraphStrategy;
  onStrategyChange?: (strategy: BranchGraphStrategy) => void;
  strategies?: BranchGraphStrategy[];
  title?: string;
  /** Overrides the computed number of commits ahead in the footer. */
  ahead?: number;
  /** Overrides the computed number of commits behind in the footer. */
  behind?: number;
  autoplay?: boolean;
  speed?: number;
  paused?: boolean;
  accent?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface GraphRow {
  id: string;
  hash: string;
  message: string;
  body?: string;
  branch: string;
  parents: string[];
  author?: string;
  authorAvatar?: string;
  time?: string;
  additions?: number;
  deletions?: number;
  files?: number;
  lane: number;
  y: number;
  synthetic?: "merge" | "squash";
}

const STRATEGY_LABELS: Record<BranchGraphStrategy, string> = {
  open: "Before",
  merge: "Merge",
  rebase: "Rebase",
  squash: "Squash",
};
const ALL_STRATEGIES: BranchGraphStrategy[] = ["open", "merge", "rebase", "squash"];
const AUTO_ORDER: BranchGraphStrategy[] = ["open", "rebase", "merge", "squash"];
const ROW_HEIGHT = 44;
const PLOT_TOP = 10;
const LANE_WIDTH = 22;
const LANE_START = 18;

const rewriteHash = (source: string, salt: string) => {
  let hash = 2166136261;
  for (const character of `${source}:${salt}`) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};

const asRows = (list: Array<Omit<GraphRow, "y">>): GraphRow[] =>
  list.map((row, index) => ({ ...row, y: PLOT_TOP + index * ROW_HEIGHT }));

function buildLayout(
  commits: BranchGraphCommit[],
  branches: BranchGraphBranch[],
  pullRequest: BranchGraphPullRequest | undefined,
  strategy: BranchGraphStrategy,
) {
  const base = branches[0]?.name ?? commits[0]?.branch ?? "main";
  const prBranch =
    pullRequest?.branch ??
    branches[1]?.name ??
    commits.find((commit) => commit.branch !== base)?.branch ??
    base;
  const laneNames: string[] = [];
  for (const branch of branches) {
    if (!laneNames.includes(branch.name)) laneNames.push(branch.name);
  }
  if (!laneNames.includes(base)) laneNames.unshift(base);
  for (const commit of commits) {
    if (!laneNames.includes(commit.branch)) laneNames.push(commit.branch);
  }
  if (!laneNames.includes(prBranch)) laneNames.push(prBranch);
  const laneOf = (branch: string) => Math.max(0, laneNames.indexOf(branch));
  const baseTip = commits.find((commit) => commit.branch === base);
  const prTip = commits.find((commit) => commit.branch === prBranch);
  const branchCommits = commits.filter((commit) => commit.branch === prBranch);
  const mainCommits = commits.filter((commit) => commit.branch !== prBranch);
  const normal = (commit: BranchGraphCommit): Omit<GraphRow, "y"> => ({
    id: commit.id,
    hash: commit.hash,
    message: commit.message,
    body: commit.body,
    branch: commit.branch,
    parents: commit.parents ?? [],
    author: commit.author,
    authorAvatar: commit.authorAvatar,
    time: commit.time,
    additions: commit.additions,
    deletions: commit.deletions,
    files: commit.files,
    lane: laneOf(commit.branch),
  });

  if (strategy === "merge") {
    const merge: Omit<GraphRow, "y"> = {
      id: "merge-preview",
      hash: rewriteHash(`${pullRequest?.number ?? 0}:${prBranch}`, "merge"),
      message: pullRequest
        ? `Merge pull request #${pullRequest.number} from ${prBranch}`
        : `Merge ${prBranch} into ${base}`,
      body: pullRequest?.title ?? "Merge the pull request into the base branch.",
      branch: base,
      parents: [baseTip?.id, prTip?.id].filter((id): id is string => Boolean(id)),
      author: "You",
      time: "just now",
      lane: 0,
      synthetic: "merge",
    };
    return { rows: asRows([merge, ...commits.map(normal)]), laneNames, base, prBranch };
  }

  if (strategy === "rebase") {
    const rebased = branchCommits.map((commit, index) => {
      const row: Omit<GraphRow, "y"> = {
        ...normal(commit),
        hash: rewriteHash(commit.hash, `rebase-${index}`),
        lane: 0,
        parents: index === branchCommits.length - 1
          ? baseTip ? [baseTip.id] : []
          : branchCommits[index + 1] ? [branchCommits[index + 1]!.id] : [],
      };
      return row;
    });
    return { rows: asRows([...rebased, ...mainCommits.map(normal)]), laneNames, base, prBranch };
  }

  if (strategy === "squash") {
    const squash: Omit<GraphRow, "y"> = {
      id: "squash-preview",
      hash: rewriteHash(`${pullRequest?.number ?? prBranch}:${pullRequest?.title ?? base}`, "squash"),
      message: pullRequest?.title ?? `Squash ${prBranch}`,
      body: `${branchCommits.length} ${branchCommits.length === 1 ? "commit" : "commits"} folded into one commit on ${base}.`,
      branch: base,
      parents: baseTip ? [baseTip.id] : [],
      author: "You",
      time: "just now",
      lane: 0,
      synthetic: "squash",
    };
    return { rows: asRows([squash, ...mainCommits.map(normal)]), laneNames, base, prBranch };
  }

  return { rows: asRows(commits.map(normal)), laneNames, base, prBranch };
}

const nodeY = (row: GraphRow) => row.y + ROW_HEIGHT / 2;

const edgePath = (parent: GraphRow, child: GraphRow) => {
  const x1 = LANE_START + parent.lane * LANE_WIDTH;
  const y1 = nodeY(parent);
  const x2 = LANE_START + child.lane * LANE_WIDTH;
  const y2 = nodeY(child);
  if (x1 === x2) return `M ${x1} ${y1} L ${x2} ${y2}`;
  const travel = y1 - y2;
  return `M ${x1} ${y1} C ${x1} ${y1 - travel * 0.55}, ${x2} ${y2 + travel * 0.35}, ${x2} ${y2}`;
};

/** The width is read once per layout and never inside the animation path. */
function usePlotWidth(ref: React.RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const read = () => setWidth(Math.max(1, node.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export const BranchGraph = React.forwardRef<HTMLElement, BranchGraphProps>(function BranchGraph({
  commits,
  branches,
  pullRequest,
  strategy,
  defaultStrategy = "open",
  onStrategyChange,
  strategies = ALL_STRATEGIES,
  title,
  ahead,
  behind,
  autoplay = true,
  speed = 1,
  paused = false,
  accent,
  label,
  className,
  style,
}, ref) {
  const rootRef = useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const plotRef = useRef<HTMLDivElement>(null);
  const plotWidth = usePlotWidth(plotRef);
  const reduced = !!useReducedMotion();

  const options = useMemo(
    () => [...new Set(strategies)].filter((item): item is BranchGraphStrategy => ALL_STRATEGIES.includes(item)),
    [strategies],
  );
  const [ownStrategy, setOwnStrategy] = useState<BranchGraphStrategy>(defaultStrategy);
  const current = strategy ?? ownStrategy;
  const [stopped, setStopped] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [keyboardId, setKeyboardId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const strategyRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const { rows, laneNames, base, prBranch } = useMemo(
    () => buildLayout(commits, branches, pullRequest, current),
    [branches, commits, current, pullRequest],
  );
  const height = PLOT_TOP * 2 + Math.max(1, rows.length) * ROW_HEIGHT;
  const laneIndex = new Map(laneNames.map((name, index) => [name, index]));
  const branchColor = (name: string) => {
    const lane = laneIndex.get(name) ?? 0;
    if (lane === 0 && accent) return accent;
    const defined = branches.find((branch) => branch.name === name)?.color;
    return defined ?? `var(--series-${(lane % 4) + 1})`;
  };
  const graphInset = LANE_START + Math.max(0, laneNames.length - 1) * LANE_WIDTH + 22;
  const rowsById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);
  const baseLane = laneIndex.get(base) ?? 0;
  const baseRows = rows.filter((row) => row.branch === base);
  const baseRail = baseRows.length
    ? {
        id: "base-rail",
        d: `M ${LANE_START + baseLane * LANE_WIDTH} ${Math.min(...baseRows.map(nodeY))} L ${LANE_START + baseLane * LANE_WIDTH} ${height - PLOT_TOP - ROW_HEIGHT / 2}`,
        color: branchColor(base),
      }
    : null;
  const edges = rows.flatMap((child) =>
    child.parents.flatMap((parentId) => {
      const parent = rowsById.get(parentId);
      return parent
        ? [{ id: `${parent.id}->${child.id}`, d: edgePath(parent, child), color: branchColor(parent.branch) }]
        : [];
    }),
  );
  const branchTips = useMemo(() => {
    const tips = new Set<string>();
    for (const branch of branches) {
      if (branch.name !== base && branch.name !== prBranch) continue;
      const tip = commits.find((commit) => commit.branch === branch.name);
      if (tip) tips.add(tip.id);
    }
    return tips;
  }, [base, branches, commits, prBranch]);

  const activeId = hoverId ?? keyboardId ?? pinnedId;
  const activeRow = activeId ? rowsById.get(activeId) : undefined;
  const activeOptionId =
    keyboardId && rowsById.has(keyboardId) ? keyboardId : rows[0]?.id ?? null;
  const titleText = title ?? pullRequest?.title ?? "Commit history";
  const heading = titleText.trim();
  const ariaLabel =
    label ??
    `${heading ? `${heading}, ` : ""}pull request${pullRequest ? ` #${pullRequest.number}` : ""} from ${prBranch} into ${base}, commit graph`;

  useEffect(() => {
    if (rows.length === 0) {
      setKeyboardId(null);
      return;
    }
    if (keyboardId && !rowsById.has(keyboardId)) setKeyboardId(rows[0]?.id ?? null);
  }, [keyboardId, rows, rowsById]);

  const announce = (next: BranchGraphStrategy) => {
    const count = commits.filter((commit) => commit.branch === prBranch).length;
    if (next === "merge") {
      setAnnouncement(`Merge: ${count} ${count === 1 ? "commit" : "commits"} joined ${base} with a merge commit.`);
    } else if (next === "rebase") {
      setAnnouncement(`Rebase: ${count} ${count === 1 ? "commit" : "commits"} replayed onto ${base} with new hashes.`);
    } else if (next === "squash") {
      setAnnouncement(`Squash: ${count} ${count === 1 ? "commit" : "commits"} folded into one commit on ${base}.`);
    } else {
      setAnnouncement(`Open: history before merging, ${count} ${count === 1 ? "commit" : "commits"} on ${prBranch}.`);
    }
  };

  const choose = (next: BranchGraphStrategy, moveFocus = false) => {
    if (!options.includes(next)) return;
    setStopped(true);
    if (strategy === undefined) setOwnStrategy(next);
    onStrategyChange?.(next);
    announce(next);
    if (moveFocus) requestAnimationFrame(() => strategyRefs.current[next]?.focus());
  };

  useEffect(() => {
    if (!autoplay || paused || hovering || stopped || reduced || strategy !== undefined || options.length < 2) {
      return;
    }
    const delay = Math.max(1200, 4200 / Math.max(0.25, speed || 1));
    const timer = window.setInterval(() => {
      setOwnStrategy((latest) => {
        const start = AUTO_ORDER.indexOf(latest);
        for (let offset = 1; offset <= AUTO_ORDER.length; offset += 1) {
          const candidate = AUTO_ORDER[(start + offset) % AUTO_ORDER.length];
          if (candidate && options.includes(candidate)) return candidate;
        }
        return latest;
      });
    }, delay);
    return () => window.clearInterval(timer);
  }, [autoplay, hovering, options, paused, reduced, speed, stopped, strategy]);

  const onStrategyKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (options.length === 0) return;
    const index = Math.max(0, options.indexOf(current));
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    const candidate = options[next];
    if (candidate) choose(candidate, true);
  };

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (rows.length === 0) return;
    const index = Math.max(0, rows.findIndex((row) => row.id === (keyboardId ?? rows[0]?.id)));
    let next = index;
    if (event.key === "ArrowDown") next = Math.min(rows.length - 1, index + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = rows.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      setPinnedId(null);
      setHoverId(null);
      setKeyboardId(null);
      return;
    } else return;
    event.preventDefault();
    setPinnedId(null);
    setHoverId(null);
    setKeyboardId(rows[next]?.id ?? null);
  };

  const optionLabel = (row: GraphRow) => {
    const tip = branchTips.has(row.id) ? ` ${row.branch} branch tip.` : "";
    const kind = row.synthetic === "merge"
      ? " Merge commit."
      : row.synthetic === "squash"
        ? " Squashed commit."
        : "";
    return `${row.message}. ${row.hash}.${row.author ? ` ${row.author}.` : ""}${row.time ? ` ${row.time}.` : ""}${tip}${kind}`;
  };

  const cardTop = activeRow
    ? (() => {
        const below = activeRow.y + ROW_HEIGHT + 8;
        const cardHeight = 154;
        const above = activeRow.y - cardHeight - 8;
        if (below + cardHeight <= height) return below;
        return Math.max(6, above);
      })()
    : 0;
  const transition: Transition = reduced || speed === 0
    ? { duration: 0 }
    : { type: "spring", stiffness: Math.max(180, 420 * Math.max(0.3, speed)), damping: 40 };

  return (
    <section
      ref={rootRef}
      className={cx(styles.card, className)}
      style={
        {
          ...style,
          "--graph-inset": `${graphInset}px`,
        } as CSSProperties
      }
      aria-label={ariaLabel}
      data-strategy={current}
      data-empty={rows.length === 0 || undefined}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => {
        setHovering(false);
        setHoverId(null);
      }}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <GitPullRequest className={styles.headIcon} size={16} strokeWidth={1.75} aria-hidden="true" />
          {heading && <h3 className={styles.title}>{heading}</h3>}
          {pullRequest && <span className={styles.number}># {pullRequest.number}</span>}
        </div>
        {options.length > 1 && (
          <div
            className={styles.segmented}
            role="radiogroup"
            aria-label="Merge strategy"
            onKeyDown={onStrategyKeyDown}
          >
            {options.map((option) => (
              <button
                key={option}
                ref={(node) => {
                  strategyRefs.current[option] = node;
                }}
                type="button"
                role="radio"
                aria-checked={current === option}
                tabIndex={current === option ? 0 : -1}
                className={styles.segment}
                data-active={current === option || undefined}
                onClick={() => choose(option)}
              >
                {STRATEGY_LABELS[option]}
              </button>
            ))}
          </div>
        )}
      </header>

      {rows.length === 0 ? (
        <p className={styles.empty}>No commits yet</p>
      ) : (
        <div
          ref={plotRef}
          className={styles.plot}
          style={{ height }}
          data-hovering={activeId ? "" : undefined}
          onPointerLeave={() => setHoverId(null)}
        >
          <svg
            className={styles.svg}
            viewBox={`0 0 ${plotWidth} ${height}`}
            width="100%"
            height={height}
            aria-hidden="true"
            focusable="false"
          >
            {baseRail ? (
              <path className={styles.rail} d={baseRail.d} stroke={baseRail.color} />
            ) : null}
            <AnimatePresence initial={false}>
              {edges.map((edge) => (
                <motion.path
                  key={edge.id}
                  className={styles.edge}
                  d={edge.d}
                  stroke={edge.color}
                  initial={reduced ? false : { opacity: 0, pathLength: 0 }}
                  animate={{ opacity: 1, pathLength: 1, d: edge.d }}
                  exit={{ opacity: 0 }}
                  transition={transition}
                />
              ))}
            </AnimatePresence>
            <AnimatePresence initial={false}>
              {rows.map((row) => {
                const color = branchColor(row.branch);
                const x = LANE_START + row.lane * LANE_WIDTH;
                return (
                  <motion.g
                    key={row.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={reduced ? { duration: 0 } : { duration: motionTokens.duration.fast }}
                  >
                    {row.synthetic === "squash" ? (
                      <rect
                        className={styles.squashDot}
                        x={x - 4.5}
                        y={nodeY(row) - 4.5}
                        width={9}
                        height={9}
                        rx={2.5}
                        data-active={activeId === row.id || undefined}
                        style={{ fill: color }}
                      />
                    ) : (
                      <circle
                        className={styles.nodeDot}
                        cx={x}
                        cy={nodeY(row)}
                        r={5.5}
                        data-merge={row.synthetic === "merge" || undefined}
                        data-active={activeId === row.id || undefined}
                        style={
                          row.synthetic === "merge"
                            ? { fill: "var(--surface)", stroke: color }
                            : { fill: color }
                        }
                      />
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </svg>

          <div
            className={styles.listBox}
            role="listbox"
            aria-label="Commits"
            tabIndex={0}
            aria-activedescendant={activeOptionId ? `commit-option-${activeOptionId}` : undefined}
            onKeyDown={onListKeyDown}
            onFocus={() => {
              if (!keyboardId) setKeyboardId(rows[0]?.id ?? null);
            }}
          >
            <AnimatePresence initial={false}>
              {rows.map((row) => {
                const color = branchColor(row.branch);
                const isMerge = row.synthetic === "merge" || row.parents.length > 1;
                return (
                  <motion.div
                    key={row.id}
                    id={`commit-option-${row.id}`}
                    role="option"
                    aria-selected={activeOptionId === row.id}
                    aria-label={optionLabel(row)}
                    className={styles.row}
                    data-active={activeId === row.id || undefined}
                    data-dimmed={activeId && activeId !== row.id ? "" : undefined}
                    data-synthetic={row.synthetic}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: row.y + 10 }}
                    animate={{ opacity: 1, y: row.y }}
                    exit={{ opacity: 0, transition: { duration: motionTokens.duration.exit } }}
                    transition={transition}
                    style={{ "--branch-color": color } as CSSProperties}
                    onPointerEnter={() => setHoverId(row.id)}
                    onPointerLeave={() => setHoverId((current) => (current === row.id ? null : current))}
                    onClick={() => setPinnedId((pinned) => (pinned === row.id ? null : row.id))}
                  >
                    <span className={styles.messageCell}>
                      {isMerge && (
                        <span className={styles.commitIcon} aria-hidden="true">
                          <GitMerge size={14} strokeWidth={1.75} />
                        </span>
                      )}
                      <span className={styles.message}>{row.message}</span>
                    </span>
                    {branchTips.has(row.id) ? (
                      <span className={styles.tag}>
                        <span className={styles.tagDot} aria-hidden="true" />
                        {row.branch}
                      </span>
                    ) : (
                      <span className={styles.tagSpacer} aria-hidden="true" />
                    )}
                    <span className={styles.author} style={{ background: color }} aria-hidden="true">
                      {row.authorAvatar ? (
                        <img src={row.authorAvatar} alt="" />
                      ) : (
                        (row.author ?? row.branch).slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <code className={styles.hash}>{row.hash}</code>
                    <span className={styles.rowTime}>{row.time}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {activeRow && (
              <motion.div
                key={activeRow.id}
                className={styles.commitCard}
                aria-hidden="true"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: motionTokens.duration.instant } }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                style={{ top: cardTop }}
              >
                <strong className={styles.cardTitle}>{activeRow.message}</strong>
                {activeRow.body && <p className={styles.cardBody}>{activeRow.body}</p>}
                <span className={styles.cardMeta}>
                  {activeRow.authorAvatar ? <img src={activeRow.authorAvatar} alt="" /> : null}
                  <span>{[activeRow.author, activeRow.time].filter(Boolean).join(" · ") || "Commit details"}</span>
                </span>
                <span className={styles.cardStats}>
                  <code className={styles.cardHash}>{activeRow.hash}</code>
                  <span className={styles.cardBranch}>
                    <span
                      className={styles.tagDot}
                      style={{ background: branchColor(activeRow.branch) }}
                      aria-hidden="true"
                    />
                    {activeRow.branch}
                  </span>
                  {(activeRow.additions !== undefined || activeRow.deletions !== undefined || activeRow.files !== undefined) ? (
                    <>
                    {activeRow.additions !== undefined ? <span data-add>+{activeRow.additions}</span> : null}
                    {activeRow.deletions !== undefined ? <span data-del>−{activeRow.deletions}</span> : null}
                    {activeRow.files !== undefined ? <span>{activeRow.files} files</span> : null}
                    </>
                  ) : null}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <footer className={styles.footer}>
        {prBranch} is {ahead ?? commits.filter((commit) => commit.branch === prBranch).length} commits ahead of {base} and {behind ?? commits.filter((commit) => commit.branch === base).length} behind.
      </footer>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  );
});
