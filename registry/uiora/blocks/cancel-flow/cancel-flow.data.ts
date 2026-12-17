export type CancelReasonId = "price" | "usage" | "feature" | "switching";
export type CancelOfferKind = "discount" | "pause" | "downgrade" | "feedback";

export interface CancelReason {
  id: CancelReasonId;
  label: string;
  detail: string;
  offer: CancelOfferKind;
}

export const cancelPlan = {
  name: "Team plan",
  workspace: "Halcyon Studio",
  seats: 8,
  price: 96,
  renews: "Renews Oct 14",
  holder: "Maya Chen",
  email: "maya@halcyon.studio",
};

export const cancelReasons: CancelReason[] = [
  {
    id: "price",
    label: "Too expensive",
    detail: "The cost is hard to justify right now",
    offer: "discount",
  },
  {
    id: "usage",
    label: "Not using it enough",
    detail: "Our work is seasonal or has slowed down",
    offer: "pause",
  },
  {
    id: "feature",
    label: "Missing a feature",
    detail: "Something we need isn't there yet",
    offer: "downgrade",
  },
  {
    id: "switching",
    label: "Moving to another tool",
    detail: "We're consolidating on one product",
    offer: "feedback",
  },
];

export const cancelFigures = {
  discount: {
    percent: 30,
    price: 67.2,
    months: 3,
    saved: 86.4,
  },
  pause: {
    maxMonths: 3,
    resumeLabels: ["Nov 14", "Dec 14", "Jan 14"],
  },
  downgrade: {
    plan: "Starter",
    price: 48,
    facts: ["Up to 10 seats", "25 GB storage", "Email support"],
  },
};

export const cancelImpacts = [
  {
    title: "8 seats are released",
    detail: "Teammates lose access when the current period ends.",
  },
  {
    title: "Shared files become read only",
    detail: "You can still open and export everything for 30 days.",
  },
  {
    title: "Automations stop running",
    detail: "Scheduled reports, reminders and integrations pause.",
  },
];

export const cancelTimeline = [
  {
    date: "Today",
    title: "Cancellation scheduled",
    detail: "No charge is made today.",
    done: true,
  },
  {
    date: "Oct 14",
    title: "Current period ends",
    detail: "The Team plan stays active until the renewal date.",
  },
  {
    date: "Nov 14",
    title: "Workspace closes",
    detail: "Your data is removed after the 30 day export window.",
  },
];

export const cancelOfferPeople = {
  discount: {
    name: "Maya Chen",
    role: "Customer success",
    quote: "I can apply this to your account today. Same plan, same seats, no interruption.",
  },
  pause: {
    name: "Maya Chen",
    role: "Customer success",
    quote: "Everything stays exactly where you left it, including your files and teammates.",
  },
  downgrade: {
    name: "Maya Chen",
    role: "Customer success",
    quote: "Starter keeps the essentials and can grow back into Team whenever you need it.",
  },
  feedback: {
    name: "Maya Chen",
    role: "Customer success",
    quote: "Tell us where you're going. If we can close the gap, I'd love the chance to try.",
  },
};
