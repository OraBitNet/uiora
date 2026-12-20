export type PageHeaderMember = {
  id: string;
  name: string;
  photo?: string;
  tone: string;
};

export type PageHeaderTab = {
  id: string;
  label: string;
  count: number;
};

export type PageHeaderMilestone = {
  id: string;
  label: string;
  date: string;
  complete: boolean;
  state: "done" | "active" | "planned";
};

export type PageHeaderActivity = {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
};

export const pageHeaderData = {
  breadcrumbs: ["Northline", "Projects", "Checkout redesign"],
  status: "On track",
  title: "Checkout redesign",
  description:
    "Rebuilding mobile checkout around saved payment methods and a single review step, then rolling it out in stages from October 14.",
  owner: "Led by Emma Collins",
  targetDate: "Oct 14",
  memberOverflow: 1,
  members: [
    { id: "emma", name: "Emma Collins", photo: "https://i.pravatar.cc/80?img=47", tone: "teal" },
    { id: "marcus", name: "Marcus Johnson", photo: "https://i.pravatar.cc/80?img=12", tone: "violet" },
    { id: "ava", name: "Ava Mitchell", photo: "https://i.pravatar.cc/80?img=32", tone: "rose" },
    { id: "sofia", name: "Sofia Ramirez", photo: "https://i.pravatar.cc/80?img=8", tone: "amber" },
  ] satisfies PageHeaderMember[],
  tabs: [
    { id: "overview", label: "Overview", count: 0 },
    { id: "issues", label: "Issues", count: 9 },
    { id: "updates", label: "Updates", count: 4 },
    { id: "files", label: "Files", count: 8 },
  ] satisfies PageHeaderTab[],
  progress: 78,
  issuesDone: 31,
  issuesTotal: 40,
  milestones: [
    { id: "payments", label: "Saved payment methods", date: "Shipped Sep 18", complete: true, state: "done" },
    { id: "review", label: "Single review step", date: "In progress, due Oct 1", complete: false, state: "active" },
    { id: "rollout", label: "Staged rollout", date: "Planned for Oct 14", complete: false, state: "planned" },
  ] satisfies PageHeaderMilestone[],
  activity: [
    { id: "a1", actor: "Ava Mitchell", action: "moved", target: "CHK-131 to review", time: "1h ago" },
    { id: "a2", actor: "Marcus Johnson", action: "merged", target: "the saved cards endpoint", time: "3h ago" },
    { id: "a3", actor: "Emma Collins", action: "shared", target: "Checkout flows v3", time: "Yesterday" },
  ] satisfies PageHeaderActivity[],
  issues: [
    { id: "CHK-138", title: "Saved card list clips the expiry date", owner: "Sofia", status: "Review", due: "Today" },
    { id: "CHK-136", title: "Add an edit link beside the review step", owner: "Emma", status: "In progress", due: "Tomorrow" },
    { id: "CHK-135", title: "Wallet sheet opens twice after a failed card", owner: "Marcus", status: "Blocked", due: "Oct 1" },
  ],
};
