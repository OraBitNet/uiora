/** Preview-only demo for ActionMorph; not part of the registry files. */
import { useState } from "react";
import { Bell, ClipboardList, FileText } from "lucide-react";
import { ActionMorph } from "../../registry/uiora/action-morph/action-morph";
import "./action-morph.demo.css";

type TaskKind = "check" | "bell" | "file";

interface TaskItem {
  title: string;
  meta?: string;
  kind: TaskKind;
  done?: boolean;
}

const initialTasks: TaskItem[] = [
  { title: "Review onboarding", meta: "Today", kind: "check" },
  { title: "Call Andre", meta: "4:30 PM", kind: "bell" },
  { title: "Send launch notes", meta: "Tomorrow", kind: "check", done: true },
  { title: "Lead with the free plan", kind: "file" },
];

export function TeamQuickCreate() {
  const [result, setResult] = useState<"success" | "failure">("success");
  const [tasks, setTasks] = useState(initialTasks);
  const openCount = tasks.filter((task) => task.kind === "check" && !task.done).length;

  return (
    <div className="uiora-am-demo">
      <div className="uiora-am-demo-stage">
        <header className="uiora-am-demo-head">
          <h3 className="uiora-am-demo-heading">Today</h3>
          <p className="uiora-am-demo-count">
            <span className="uiora-am-demo-number">{openCount}</span> open task
          </p>
        </header>
        <ul className="uiora-am-demo-list">
          {tasks.map((task) => (
            <li key={task.title} className="uiora-am-demo-row" data-done={task.done || undefined}>
              {task.kind === "check" ? (
                <input
                  className="uiora-am-demo-check"
                  type="checkbox"
                  checked={Boolean(task.done)}
                  aria-label={`Mark ${task.title} complete`}
                  onChange={() =>
                    setTasks((current) =>
                      current.map((entry) =>
                        entry.title === task.title ? { ...entry, done: !entry.done } : entry,
                      ),
                    )
                  }
                />
              ) : (
                <span className="uiora-am-demo-kind" aria-hidden="true">
                  {task.kind === "bell" ? (
                    <Bell size={16} strokeWidth={1.7} />
                  ) : (
                    <FileText size={16} strokeWidth={1.7} />
                  )}
                </span>
              )}
              <span className="uiora-am-demo-task">{task.title}</span>
              {task.meta ? <span className="uiora-am-demo-meta">{task.meta}</span> : null}
            </li>
          ))}
        </ul>
        <div className="uiora-am-demo-corner">
          <ActionMorph
            label="Create"
            actions={[
              {
                id: "task",
                label: "Task",
                description: "Add to your list",
                shortcut: "T",
                icon: <ClipboardList strokeWidth={1.7} />,
                fields: [
                  { name: "title", label: "Task", placeholder: "What needs doing?", required: true },
                  {
                    name: "due",
                    label: "Due",
                    type: "select",
                    options: ["Today", "Tomorrow", "Next week"],
                  },
                ],
              },
              {
                id: "note",
                label: "Note",
                description: "Private to you",
                shortcut: "N",
                icon: <FileText strokeWidth={1.7} />,
                fields: [
                  {
                    name: "note",
                    label: "Note",
                    type: "textarea",
                    placeholder: "Write it down…",
                    required: true,
                  },
                ],
              },
              {
                id: "reminder",
                label: "Reminder",
                description: "Nudge me at a set time",
                shortcut: "R",
                icon: <Bell strokeWidth={1.7} />,
                fields: [
                  {
                    name: "reminder",
                    label: "Remind me about",
                    placeholder: "Call the studio",
                    required: true,
                  },
                  {
                    name: "when",
                    label: "When",
                    type: "select",
                    options: ["Later today", "Tomorrow", "Next week"],
                  },
                ],
              },
            ]}
            onSubmit={async ({ actionId, values }) => {
              await new Promise((resolve) => window.setTimeout(resolve, 650));
              if (result === "failure") throw new Error("Preview failure");
              if (actionId === "task" && values.title) {
                setTasks((current) => [
                  ...current,
                  { title: values.title, meta: values.due ?? "Today", kind: "check" },
                ]);
              }
              if (actionId === "note" && values.note) {
                setTasks((current) => [
                  ...current,
                  { title: values.note, meta: "Note", kind: "file" },
                ]);
              }
              if (actionId === "reminder" && values.reminder) {
                setTasks((current) => [
                  ...current,
                  { title: values.reminder, meta: values.when ?? "Tomorrow", kind: "bell" },
                ]);
              }
            }}
          />
        </div>
      </div>
      <div className="uiora-am-demo-controls">
        <fieldset className="uiora-am-demo-segmented">
          <legend className="uiora-am-demo-legend">Simulated result</legend>
          <button type="button" aria-pressed={result === "success"} onClick={() => setResult("success")}>
            Success
          </button>
          <button type="button" aria-pressed={result === "failure"} onClick={() => setResult("failure")}>
            Failure
          </button>
        </fieldset>
      </div>
    </div>
  );
}
