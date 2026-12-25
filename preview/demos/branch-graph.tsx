/** Preview-only demo for BranchGraph; not part of the registry files. */
import { BranchGraph } from "../../registry/uiora/branch-graph/branch-graph";
import type { BranchGraphCommit } from "../../registry/uiora/branch-graph/branch-graph";

const commits: BranchGraphCommit[] = [
  {
    id: "checkout-8",
    hash: "9f2c1ab",
    message: "Save cards",
    body: "Keeps the saved-card shortcut on the payment step.",
    branch: "feat/checkout",
    parents: ["checkout-6"],
    author: "Chloe Nguyen",
    authorAvatar: "/media/people/chloe-nguyen.webp",
    time: "2 hours ago",
    additions: 184,
    deletions: 32,
    files: 6,
  },
  {
    id: "main-3",
    hash: "4e81d07",
    message: "Update SDK",
    body: "Moves the storefront onto the current payments SDK.",
    branch: "main",
    parents: ["main-1"],
    author: "Daniel Kim",
    authorAvatar: "/media/people/daniel-kim.webp",
    time: "5 hours ago",
    additions: 38,
    deletions: 12,
    files: 3,
  },
  {
    id: "checkout-7",
    hash: "c7a3e52",
    message: "Add Apple Pay button",
    branch: "feat/checkout",
    parents: ["checkout-5"],
    author: "Chloe Nguyen",
    authorAvatar: "/media/people/chloe-nguyen.webp",
    time: "Yesterday",
    additions: 96,
    deletions: 4,
    files: 2,
  },
  {
    id: "checkout-6",
    hash: "2d9b6f4",
    message: "Merge rounding fix",
    branch: "feat/checkout",
    parents: ["checkout-4", "rounding-1"],
    author: "Sofia Ramirez",
    authorAvatar: "/media/people/sofia-ramirez.webp",
    time: "Yesterday",
    additions: 24,
    deletions: 18,
    files: 4,
  },
  {
    id: "rounding-1",
    hash: "a15e3c9",
    message: "Round tax per line item",
    branch: "fix/rounding",
    parents: ["checkout-4"],
    author: "Sofia Ramirez",
    authorAvatar: "/media/people/sofia-ramirez.webp",
    time: "2 days ago",
    additions: 12,
    deletions: 9,
    files: 2,
  },
  {
    id: "checkout-5",
    hash: "6b04d8e",
    message: "Split payment step",
    branch: "feat/checkout",
    parents: ["checkout-3"],
    author: "Chloe Nguyen",
    authorAvatar: "/media/people/chloe-nguyen.webp",
    time: "2 days ago",
    additions: 152,
    deletions: 61,
    files: 8,
  },
  {
    id: "checkout-4",
    hash: "e3c72a0",
    message: "Add order summary",
    branch: "feat/checkout",
    parents: ["checkout-2"],
    author: "Marcus Johnson",
    authorAvatar: "/media/people/marcus-johnson.webp",
    time: "3 days ago",
    additions: 212,
    deletions: 48,
    files: 11,
  },
  {
    id: "checkout-2",
    hash: "0f5d9b3",
    message: "Ship checkout v1",
    branch: "feat/checkout",
    parents: ["main-1"],
    author: "Marcus Johnson",
    authorAvatar: "/media/people/marcus-johnson.webp",
    time: "4 days ago",
    additions: 420,
    deletions: 0,
    files: 14,
  },
];

export function MergePreview() {
  return (
    <div style={{ width: "min(100%, 737px)" }}>
      <BranchGraph
        commits={commits}
        branches={[
          { name: "main", color: "var(--tone-sky)" },
          { name: "feat/checkout", color: "var(--tone-violet)" },
          { name: "fix/rounding", color: "var(--tone-teal)" },
        ]}
        pullRequest={{
          number: 482,
          title: "Checkout redesign",
          branch: "feat/checkout",
        }}
        ahead={3}
        behind={3}
        autoplay={false}
        label="Checkout redesign pull request branch graph"
      />
    </div>
  );
}
