/**
 * Timeline 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { CalendarClock, Plus, Rocket, ShieldAlert } from "lucide-react";
import { Timeline } from "../../registry/uiora/timeline/timeline";
import type { TimelineEvent } from "../../registry/uiora/timeline/timeline";

const face = (name: string) => `/media/people/${name}.svg`;

/** Fixed reference time so relative labels and day groups stay identical on the server and in the browser. */
const NOW = Date.UTC(2026, 8, 21, 14, 32);

const timelineEvents: TimelineEvent[] = [
  {
    id: "merge",
    at: "2026-09-21T14:21:00Z",
    actor: "Emma Collins",
    title: "merged Checkout redesign into main",
    meta: "Pull request #482",
    avatar: face("emma-collins"),
    detail: (
      <dl className="s-activity-stats">
        <div>
          <dt>Files changed</dt>
          <dd>14</dd>
        </div>
        <div>
          <dt>Reviews</dt>
          <dd>2</dd>
        </div>
        <div>
          <dt>Checks</dt>
          <dd>6 / 6</dd>
        </div>
      </dl>
    ),
  },
  {
    id: "deploy",
    at: "2026-09-21T13:05:00Z",
    title: "Staging deploy passed",
    meta: "Build 1,284 · 4m 12s",
    icon: <Rocket />,
    tone: "success",
  },
  {
    id: "comment",
    at: "2026-09-21T11:48:00Z",
    actor: "Ava Mitchell",
    title: "commented on Billing settings",
    meta: "Design review",
    avatar: face("ava-mitchell"),
    detail: <p className="s-activity-quote">“The billing copy needs one more pass before we ship.”</p>,
  },
  {
    id: "review",
    at: "2026-09-21T09:30:00Z",
    actor: "Marcus Johnson",
    title: "moved Apple Pay support to In review",
    meta: "Sprint 38",
    avatar: face("marcus-johnson"),
  },
  {
    id: "notes",
    at: "2026-09-18T17:40:00Z",
    actor: "Sofia Ramirez",
    title: "updated the release notes",
    meta: "v2.8 draft",
    avatar: face("sofia-ramirez"),
    detail: <p className="s-activity-note">Reminder sends Thursday 09:00 to the release channel.</p>,
  },
  {
    id: "schedule",
    at: "2026-09-18T15:12:00Z",
    title: "scheduled release v2.8",
    meta: "Thursday, 10:00 to 11:00",
    icon: <CalendarClock />,
  },
  {
    id: "failed",
    at: "2026-09-18T10:03:00Z",
    title: "Checkout tests failed on main",
    meta: "Build 1,279 · 2 failing",
    icon: <ShieldAlert />,
    tone: "danger",
    detail: <p className="s-activity-copy">Two snapshot tests in the payment step drifted after the copy change.</p>,
  },
  {
    id: "designs",
    at: "2026-09-17T16:26:00Z",
    actor: "Emma Collins",
    title: "shared new checkout designs",
    meta: "14 frames",
    avatar: face("emma-collins"),
  },
  {
    id: "brief",
    at: "2026-09-17T11:10:00Z",
    actor: "Ava Mitchell",
    title: "created the project brief",
    meta: "Q4 roadmap",
    avatar: face("ava-mitchell"),
  },
];

/** Add update 每次写入一条，五条轮流出现；时间统一取参考时钟，因此标签恒为 Now，服务端与客户端一致。 */
const sampleUpdates: Omit<TimelineEvent, "at">[] = [
  {
    id: "approve",
    actor: "Marcus Johnson",
    title: "approved Saved cards",
    meta: "Pull request #483",
    avatar: face("marcus-johnson"),
  },
  {
    id: "rollout",
    title: "Production rollout started",
    meta: "v2.8 · 10 percent of accounts",
    icon: <Rocket />,
  },
  {
    id: "release-notes",
    actor: "Sofia Ramirez",
    title: "commented on the release notes",
    meta: "v2.8 draft",
    avatar: face("sofia-ramirez"),
  },
  {
    id: "apple-pay",
    actor: "Jasmine Brooks",
    title: "marked Apple Pay support done",
    meta: "Sprint 38",
    avatar: face("jasmine-brooks"),
  },
  {
    id: "screenshots",
    actor: "Emma Collins",
    title: "uploaded 3 screenshots",
    meta: "Declined payment states",
    avatar: face("emma-collins"),
  },
];

export function ProjectActivity() {
  const [added, setAdded] = React.useState<TimelineEvent[]>([]);
  const addUpdate = () =>
    setAdded(previous => {
      const sample = sampleUpdates[previous.length % sampleUpdates.length]!;
      return [{ ...sample, id: `${sample.id}-${previous.length}`, at: NOW }, ...previous];
    });
  return (
    <div className="s-activity-timeline">
      <div className="s-activity-timeline-head">
        <div className="s-activity-timeline-heading">
          <h2 className="s-activity-timeline-title">Checkout redesign</h2>
          <p className="s-activity-timeline-subtitle">Project activity</p>
        </div>
        <button type="button" className="s-activity-timeline-add" aria-label="Add update" onClick={addUpdate}>
          <Plus aria-hidden />
          Add <span className="s-activity-timeline-add-noun">update</span>
        </button>
      </div>
      <Timeline events={[...added, ...timelineEvents]} now={NOW} label="Project activity" defaultExpanded={["merge"]} />
    </div>
  );
}
