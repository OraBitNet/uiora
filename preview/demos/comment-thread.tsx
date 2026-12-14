/**
 * CommentThread 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { CommentThread } from "../../registry/uiora/comment-thread/comment-thread";
import type { CommentAuthor, ThreadComment } from "../../registry/uiora/comment-thread/comment-thread";

const face = (name: string) => `/media/people/${name}.svg`;

const emma: CommentAuthor = { id: "emma", name: "Emma Collins", avatar: face("emma-collins") };
const jasmine: CommentAuthor = { id: "jasmine", name: "Jasmine Brooks", avatar: face("jasmine-brooks") };
const marcus: CommentAuthor = { id: "marcus", name: "Marcus Johnson", avatar: face("marcus-johnson") };
const daniel: CommentAuthor = { id: "daniel", name: "Daniel Kim", avatar: face("daniel-kim") };
const chloe: CommentAuthor = { id: "chloe", name: "Chloe Nguyen", avatar: face("chloe-nguyen") };

const threadComments: ThreadComment[] = [
  {
    id: "c1",
    author: jasmine,
    body: "Can we try a shorter headline here? @Emma Collins had a version that fit on one line at 390 px.",
    createdAt: "2h",
    reactions: [{ emoji: "🔥", users: ["marcus", "daniel"] }],
    replies: [
      {
        id: "c1-r1",
        author: emma,
        body: "Yes, “Plan less. Ship more.” Dropping it into the file now.",
        createdAt: "1h",
        reactions: [{ emoji: "🎉", users: ["jasmine"] }],
      },
    ],
  },
  {
    id: "c2",
    author: marcus,
    body: "Works for me. It also saves the second line on mobile.",
    createdAt: "48m",
  },
  {
    id: "c3",
    author: daniel,
    body: "Once this lands I'll update the social image copy to match. @Chloe Nguyen can you check the click through numbers after?",
    createdAt: "30m",
    reactions: [{ emoji: "👀", users: ["emma"] }],
  },
];

export function ReviewThread() {
  const [seed, setSeed] = React.useState(0);
  return (
    <div className="s-activity-thread">
      <CommentThread
        key={seed}
        title="Hero headline"
        defaultComments={threadComments}
        currentUser={emma}
        people={[emma, jasmine, marcus, daniel, chloe]}
        defaultResolved={false}
      />
      <div className="s-activity-thread-bar">
        <span className="s-activity-sr-only">Signed in as Emma Collins</span>
        <button type="button" className="s-activity-thread-reset" onClick={() => setSeed(value => value + 1)}>
          Reset
        </button>
      </div>
    </div>
  );
}
