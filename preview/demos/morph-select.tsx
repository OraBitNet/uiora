/**
 * MorphSelect 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleDotDashed,
  CircleX,
  Minus,
  OctagonAlert,
  SignalHigh,
  SignalLow,
  SignalMedium,
  UserRound,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MorphSelect } from "../../registry/uiora/morph-select/morph-select";

const iconProps = { size: 16, strokeWidth: 1.75 } as const;

const people = {
  "emma-collins": "Emma Collins",
  "marcus-johnson": "Marcus Johnson",
  "jasmine-brooks": "Jasmine Brooks",
  "olivia-bennett": "Olivia Bennett",
  "daniel-kim": "Daniel Kim",
  "jordan-reyes": "Jordan Reyes",
  "mateo-alvarez": "Mateo Alvarez",
  "nathan-cole": "Nathan Cole",
  "hannah-walsh": "Hannah Walsh",
} as const;

const personRoles: Record<keyof typeof people, string> = {
  "emma-collins": "Product designer",
  "marcus-johnson": "Frontend engineer",
  "jasmine-brooks": "Design lead",
  "olivia-bennett": "Platform engineer",
  "daniel-kim": "Backend engineer",
  "jordan-reyes": "Support specialist",
  "mateo-alvarez": "Mobile engineer",
  "nathan-cole": "Engineering manager",
  "hannah-walsh": "Customer success",
};

function personOption(id: keyof typeof people, extra?: Record<string, unknown>) {
  return {
    value: id,
    label: people[id],
    icon: (
      <img
        src={`/media/people/${id}.svg`}
        alt=""
        width={40}
        height={40}
        aria-hidden="true"
      />
    ),
    keywords: personRoles[id],
    ...extra,
  };
}

const statusItems = [
  {
    label: "Open",
    options: [
      {
        value: "backlog",
        label: "Backlog",
        icon: <CircleDashed {...iconProps} aria-hidden="true" />,
      },
      {
        value: "todo",
        label: "Todo",
        icon: <Circle {...iconProps} aria-hidden="true" />,
      },
      {
        value: "in-progress",
        label: "In progress",
        icon: <CircleDotDashed {...iconProps} aria-hidden="true" />,
      },
      {
        value: "in-review",
        label: "In review",
        icon: <CircleDot {...iconProps} aria-hidden="true" />,
      },
    ],
  },
  {
    label: "Closed",
    options: [
      {
        value: "done",
        label: "Done",
        icon: <CircleCheck {...iconProps} aria-hidden="true" />,
      },
      {
        value: "canceled",
        label: "Canceled",
        icon: <CircleX {...iconProps} aria-hidden="true" />,
      },
    ],
  },
];

const priorityItems = [
  {
    value: "none",
    label: "No priority",
    icon: <Minus {...iconProps} aria-hidden="true" />,
  },
  {
    value: "urgent",
    label: "Urgent",
    icon: <OctagonAlert {...iconProps} aria-hidden="true" />,
  },
  {
    value: "high",
    label: "High",
    icon: <SignalHigh {...iconProps} aria-hidden="true" />,
  },
  {
    value: "medium",
    label: "Medium",
    icon: <SignalMedium {...iconProps} aria-hidden="true" />,
  },
  {
    value: "low",
    label: "Low",
    icon: <SignalLow {...iconProps} aria-hidden="true" />,
  },
];

const assigneeItems = [
  {
    value: "unassigned",
    label: "Unassigned",
    icon: <UserRound {...iconProps} aria-hidden="true" />,
  },
  { label: "Design", options: [personOption("emma-collins"), personOption("jasmine-brooks")] },
  {
    label: "Engineering",
    options: [
      personOption("marcus-johnson", { meta: "3 open" }),
      personOption("olivia-bennett", { meta: "5 open" }),
      personOption("daniel-kim", { meta: "1 open" }),
      personOption("mateo-alvarez", { meta: "4 open" }),
      personOption("nathan-cole", { meta: "Away", disabled: true }),
    ],
  },
  {
    label: "Support",
    options: [personOption("hannah-walsh"), personOption("jordan-reyes")],
  },
];

export function IssueProperties() {
  const reduced = useReducedMotion();
  const [activity, setActivity] = React.useState([
    { id: 0, text: "Emma Collins opened this issue" },
  ]);

  const log =
    (field: string) =>
    (_value: string, option: { label: string }) => {
      setActivity((previous) =>
        [
          {
            id: (previous[0]?.id ?? 0) + 1,
            text: `You set ${field} to ${option.label}`,
          },
          ...previous,
        ].slice(0, 3),
      );
    };

  return (
    <div className="s-morph-stage">
      <article className="s-morph-card">
        <header className="s-morph-head">
          <h3 className="s-morph-title">Checkout button stalls on Safari 17</h3>
          <p className="s-morph-body">
            Tapping Pay leaves the spinner running after the card is approved.
            Reproduced on iOS and macOS.
          </p>
        </header>
        <dl className="s-morph-properties">
          <div className="s-morph-row">
            <dt aria-hidden="true">Status</dt>
            <dd>
              <MorphSelect
                label="Status"
                hideLabel
                items={statusItems}
                defaultValue="in-progress"
                align="end"
                panelWidth={232}
                onValueChange={log("status")}
              />
            </dd>
          </div>
          <div className="s-morph-row">
            <dt aria-hidden="true">Assignee</dt>
            <dd>
              <MorphSelect
                label="Assignee"
                hideLabel
                items={assigneeItems}
                defaultValue="marcus-johnson"
                align="end"
                panelWidth={264}
                searchPlaceholder="Find a teammate"
                onValueChange={log("assignee")}
              />
            </dd>
          </div>
          <div className="s-morph-row">
            <dt aria-hidden="true">Priority</dt>
            <dd>
              <MorphSelect
                label="Priority"
                hideLabel
                items={priorityItems}
                defaultValue="high"
                align="end"
                panelWidth={208}
                onValueChange={log("priority")}
              />
            </dd>
          </div>
        </dl>
        <ol className="s-morph-log" aria-label="Activity" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            {activity.map((entry) => (
              <motion.li
                key={entry.id}
                layout={!reduced}
                className="s-morph-entry"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.15 }
                    : { type: "spring", stiffness: 380, damping: 34 }
                }
              >
                {entry.text}
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </article>
    </div>
  );
}