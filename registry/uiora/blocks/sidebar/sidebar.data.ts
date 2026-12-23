export type RailNavItem = {
  id: string;
  label: string;
  icon: string;
  count?: number;
  children?: { id: string; label: string }[];
};

export const railPrimaryItems: RailNavItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", count: 4 },
];

export const railWorkspaceItems: RailNavItem[] = [
  {
    id: "projects",
    label: "Projects",
    icon: "folder",
    children: [
      { id: "checkout-redesign", label: "Checkout redesign" },
      { id: "mobile-onboarding", label: "Mobile onboarding" },
      { id: "design-system", label: "Design system 2.0" },
    ],
  },
  { id: "roadmap", label: "Roadmap", icon: "route" },
  { id: "research", label: "Research", icon: "flask" },
];

export const railPinnedItems: RailNavItem[] = [
  { id: "q4-plan", label: "Q4 launch plan", icon: "file" },
  { id: "critique-notes", label: "Critique notes", icon: "message" },
];

export const railProfile = {
  name: "Emma Collins",
  role: "Product designer",
};

export const railProject = {
  workspace: "Northline",
  crumbs: ["Northline", "Projects", "Checkout redesign"],
  title: "Checkout redesign",
  summary: "Fewer steps from bag to confirmation. Beta opens October 14.",
  stats: [
    { id: "screens", label: "Screens", value: 38 },
    { id: "issues", label: "Open issues", value: 7 },
    { id: "beta", label: "Days to beta", value: 22 },
  ],
  screens: [
    {
      id: "address",
      title: "Address step",
      description: "Autocomplete and postcode order",
      status: "In review",
      tone: "info",
      person: "Marcus Johnson",
      when: "Today",
    },
    {
      id: "payment",
      title: "Payment sheet",
      description: "Apple Pay and saved cards",
      status: "In progress",
      tone: "neutral",
      person: "Jasmine Brooks",
      when: "Thu",
    },
    {
      id: "confirmation",
      title: "Confirmation",
      description: "Receipt, tracking, and next steps",
      status: "Done",
      tone: "success",
      person: "Emma Collins",
      when: "Mon",
    },
  ],
  members: ["Marcus Johnson", "Jasmine Brooks", "Emma Collins"],
};

export type WorkspaceOption = {
  id: string;
  name: string;
  plan: string;
  planLabel: string;
  members: number;
  memberLabel: string;
  mark: "flow" | "leaf" | "photo";
  color?: string;
  photo?: string;
};

export const workspaceOptions: WorkspaceOption[] = [
  {
    id: "northwind",
    name: "Northwind",
    plan: "Business",
    planLabel: "Business plan",
    members: 24,
    memberLabel: "24 members",
    mark: "flow",
    color: "#2f5bea",
  },
  {
    id: "fieldwork",
    name: "Fieldwork Labs",
    plan: "Team",
    planLabel: "Team plan",
    members: 8,
    memberLabel: "8 members",
    mark: "leaf",
    color: "#1d7f55",
  },
  {
    id: "personal",
    name: "Personal",
    plan: "Free",
    planLabel: "Free plan",
    members: 1,
    memberLabel: "Just you",
    mark: "photo",
    photo: "/media/people/emma-collins.svg",
  },
];

export type WorkspaceFavorite = {
  id: string;
  name: string;
  icon: string;
  workspace: string;
};

export const workspaceFavorites: WorkspaceFavorite[] = [
  { id: "checkout-flows", name: "Checkout flows", icon: "frame", workspace: "northwind" },
  { id: "critique-notes", name: "Critique notes", icon: "file", workspace: "northwind" },
  { id: "q4-roadmap", name: "Q4 roadmap", icon: "map", workspace: "northwind" },
  { id: "component-audit", name: "Component audit", icon: "grid", workspace: "northwind" },
  { id: "interview-synthesis", name: "Interview synthesis", icon: "file", workspace: "fieldwork" },
  { id: "patient-journey", name: "Patient journey", icon: "map", workspace: "fieldwork" },
  { id: "booking-prototype", name: "Booking prototype", icon: "frame", workspace: "fieldwork" },
  { id: "case-study-draft", name: "Case study draft", icon: "file", workspace: "personal" },
  { id: "type-explorations", name: "Type explorations", icon: "grid", workspace: "personal" },
];

export type WorkspaceProject = {
  id: string;
  name: string;
  tone: "blue" | "green" | "violet" | "amber" | "coral" | "slate";
  workspace: string;
  unread?: boolean;
};

export const workspaceProjects: WorkspaceProject[] = [
  { id: "checkout-redesign", name: "Checkout redesign", tone: "blue", workspace: "northwind" },
  { id: "mobile-app", name: "Mobile app 4.0", tone: "green", workspace: "northwind", unread: true },
  { id: "design-system", name: "Design system", tone: "violet", workspace: "northwind" },
  { id: "onboarding", name: "Onboarding", tone: "amber", workspace: "northwind", unread: true },
  { id: "help-center", name: "Help center", tone: "coral", workspace: "northwind" },
  { id: "admin-console", name: "Admin console", tone: "slate", workspace: "northwind" },
  { id: "clinic-scheduling", name: "Clinic scheduling", tone: "green", workspace: "fieldwork" },
  { id: "patient-intake", name: "Patient intake", tone: "blue", workspace: "fieldwork", unread: true },
  { id: "research-ops", name: "Research ops", tone: "amber", workspace: "fieldwork" },
  { id: "accessibility-audit", name: "Accessibility audit", tone: "violet", workspace: "fieldwork", unread: true },
  { id: "portfolio-2026", name: "Portfolio 2026", tone: "coral", workspace: "personal" },
  { id: "tide-weather", name: "Tide weather app", tone: "blue", workspace: "personal", unread: true },
  { id: "icon-set", name: "Icon set", tone: "slate", workspace: "personal" },
];

export const workspaceUser = {
  name: "Emma Collins",
  status: "Active",
  awayLabel: "Set away",
  online: true,
};

export const workspaceStorage = {
  usedGb: 38.4,
  totalGb: 100,
  percent: 38,
  label: "Storage",
};

export type InboxFolder = {
  id: string;
  label: string;
  icon: string;
  count?: number;
  strong?: boolean;
};

export const inboxFolders: InboxFolder[] = [
  { id: "inbox", label: "Inbox", icon: "inbox", count: 4, strong: true },
  { id: "starred", label: "Starred", icon: "star", count: 2 },
  { id: "snoozed", label: "Snoozed", icon: "clock", count: 2 },
  { id: "sent", label: "Sent", icon: "send" },
  { id: "drafts", label: "Drafts", icon: "file", count: 1 },
  { id: "archive", label: "Archive", icon: "archive" },
];

export const inboxMoreFolders: InboxFolder[] = [
  { id: "all-mail", label: "All mail", icon: "mail" },
  { id: "spam", label: "Spam", icon: "shield-alert", count: 1, strong: true },
  { id: "trash", label: "Trash", icon: "trash" },
];

export type InboxLabel = {
  id: string;
  label: string;
  tone: "design" | "launch" | "research" | "hiring";
  count: number;
};

export const inboxLabels: InboxLabel[] = [
  { id: "design", label: "Design review", tone: "design", count: 4 },
  { id: "launch", label: "Launch", tone: "launch", count: 4 },
  { id: "research", label: "Research", tone: "research", count: 2 },
  { id: "hiring", label: "Hiring", tone: "hiring", count: 1 },
];

export type InboxMessage = {
  id: string;
  sender: string;
  subject: string;
  preview: string;
  time: string;
  unread?: boolean;
  starred?: boolean;
  folder: string;
  label: "design" | "launch" | "research" | "hiring";
  tone: string;
};

export const inboxMessages: InboxMessage[] = [
  {
    id: "m1",
    sender: "Emma Collins",
    subject: "Onboarding prototype, round two",
    preview: "I tightened the handoff between steps two and three and left notes on the empty states.",
    time: "9:42 AM",
    unread: true,
    folder: "inbox",
    label: "design",
    tone: "rose",
  },
  {
    id: "m2",
    sender: "Ava Mitchell",
    subject: "Launch checklist: four items left",
    preview: "Pricing copy and the status page are the last blockers before Tuesday.",
    time: "9:10 AM",
    unread: true,
    starred: true,
    folder: "inbox",
    label: "launch",
    tone: "teal",
  },
  {
    id: "m3",
    sender: "Marcus Johnson",
    subject: "Menu and table states for Thursday",
    preview: "Two interaction questions before the review, plus what already feels right.",
    time: "8:18 AM",
    unread: true,
    folder: "inbox",
    label: "design",
    tone: "amber",
  },
  {
    id: "m4",
    sender: "Jasmine Brooks",
    subject: "Preview build 412 is live",
    preview: "Keyboard fixes and the reduced motion pass are in. The link is in the thread.",
    time: "Yesterday",
    folder: "inbox",
    label: "launch",
    tone: "violet",
  },
  {
    id: "m5",
    sender: "Emma Collins",
    subject: "Interview notes from the Lisbon sessions",
    preview: "Six sessions, three strong patterns. The export flow came up in every one.",
    time: "Yesterday",
    folder: "inbox",
    label: "research",
    tone: "rose",
  },
  {
    id: "m6",
    sender: "Marcus Johnson",
    subject: "Portfolio review for the senior role",
    preview: "Two candidates stood out. Could you take the second review on Friday?",
    time: "Sun",
    unread: true,
    folder: "inbox",
    label: "hiring",
    tone: "amber",
  },
  {
    id: "m7",
    sender: "Ava Mitchell",
    subject: "Status page copy, final pass",
    preview: "I shortened the incident states and matched the tone of the docs.",
    time: "Sat",
    folder: "inbox",
    label: "launch",
    tone: "teal",
  },
  {
    id: "m8",
    sender: "Sofia Ramirez",
    subject: "Brand illustration source files",
    preview: "The layered files are in the shared drive, with a small usage note.",
    time: "Fri",
    starred: true,
    folder: "archive",
    label: "design",
    tone: "violet",
  },
  {
    id: "m9",
    sender: "Jasmine Brooks",
    subject: "Snoozed: pricing page audit",
    preview: "Picking this back up next week with the new copy deck.",
    time: "Mon",
    folder: "snoozed",
    label: "launch",
    tone: "violet",
  },
  {
    id: "m10",
    sender: "Theo Martin",
    subject: "Snoozed: migration dry run",
    preview: "Rollback notes and the list of owners for each step.",
    time: "Mon",
    folder: "snoozed",
    label: "research",
    tone: "teal",
  },
  {
    id: "m11",
    sender: "Sofia Ramirez",
    subject: "Draft: onboarding email rewrite",
    preview: "A shorter first email with one clear next step.",
    time: "Now",
    folder: "drafts",
    label: "design",
    tone: "violet",
  },
  {
    id: "m12",
    sender: "Rewards Center",
    subject: "Your reward is waiting",
    preview: "Confirm your details before the offer expires tonight.",
    time: "Thu",
    unread: true,
    folder: "spam",
    label: "hiring",
    tone: "amber",
  },
];

export const inboxUser = {
  name: "Sofia Ramirez",
  email: "sofia@fieldnote.studio",
};

export type DocsPage = {
  id: string;
  label: string;
  description?: string;
};

export type DocsGroup = {
  id: string;
  label: string;
  icon: string;
  pages: DocsPage[];
  open?: boolean;
};

export const docsVersions = [
  { value: "v4.12", label: "v4.12 (latest)" },
  {
    value: "v4.11",
    label: "v4.11",
    notice: "You're reading v4.11. Version 4.12 adds disputes and the Go SDK.",
  },
  {
    value: "v3.9",
    label: "v3.9 (legacy)",
    notice: "v3.9 is a legacy version and gets security fixes until March 31, 2027.",
  },
];

export const docsGroups: DocsGroup[] = [
  {
    id: "getting-started",
    label: "Getting started",
    icon: "rocket",
    open: true,
    pages: [
      { id: "introduction", label: "Introduction" },
      { id: "quickstart", label: "Quickstart" },
      { id: "authentication", label: "Authentication" },
      { id: "rate-limits", label: "Rate limits" },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    icon: "boxes",
    pages: [
      { id: "errors", label: "Errors" },
      { id: "changelog", label: "Changelog" },
      { id: "status", label: "Status page" },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    icon: "credit-card",
    pages: [
      { id: "payment-intents", label: "Payment intents" },
      { id: "refunds", label: "Refunds" },
      { id: "payouts", label: "Payouts" },
    ],
  },
  {
    id: "webhooks",
    label: "Webhooks",
    icon: "webhook",
    open: true,
    pages: [
      { id: "webhooks-overview", label: "Overview" },
      { id: "verify-signatures", label: "Verify signatures" },
      { id: "retries", label: "Retries and backoff" },
      { id: "event-types", label: "Event types" },
    ],
  },
  {
    id: "sdks",
    label: "SDKs",
    icon: "code",
    pages: [
      { id: "node-sdk", label: "Node.js", description: "Network retries" },
      { id: "python-sdk", label: "Python" },
      { id: "go-sdk", label: "Go" },
    ],
  },
];

export const docsArticle = {
  eyebrow: "Webhooks",
  title: "Verify signatures",
  lede: "Every webhook request is signed, so you can confirm it came from Halden and wasn't changed on the way.",
  author: "Ava Mitchell",
  updated: "Sep 18, 2026",
  sections: [
    {
      id: "how",
      title: "How signing works",
      paragraphs: [
        "Each request carries a Halden-Signature header with a timestamp and an HMAC-SHA256 signature. The signature covers the timestamp and the raw request body, computed with your endpoint's signing secret.",
      ],
      code: {
        label: "Request header",
        language: "http",
        code: "Halden-Signature: t=1758451200,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd",
      },
    },
    {
      id: "secret",
      title: "Find your signing secret",
      paragraphs: [
        "Each endpoint has its own secret that starts with whsec_. You'll find it under Developers → Webhooks, in the endpoint's details.",
        "Rolling a secret keeps the previous one valid for 24 hours, so events sent during a deploy still verify.",
      ],
    },
    {
      id: "sdk",
      title: "Verify with the SDK",
      paragraphs: [
        "Pass the raw body, not parsed JSON. Parsing and serializing again changes the whitespace, and the signature no longer matches.",
      ],
      code: {
        label: "app/webhooks/route.ts",
        language: "ts",
        code: 'const secret = process.env.HALDEN_WEBHOOK_SECRET!;\n\nexport async function POST(request: Request) {\n  const body = await request.text();\n  const event = verifyWebhook(body, request.headers, secret);\n\n  if (event.type === "order.paid") await fulfil(event.data.order);\n  return new Response(null, { status: 204 });\n}',
      },
      note: "Test locally with halden listen --forward-to localhost:3000/webhooks. The CLI signs each event with a temporary secret it prints on start.",
    },
    {
      id: "manual",
      title: "Verify without the SDK",
      paragraphs: ["If there's no SDK for your language, verification takes four steps."],
      steps: [
        "Split the header on commas and read t and v1.",
        "Join t, a period, and the raw body into one string.",
        "Compute an HMAC-SHA256 of that string with your signing secret.",
        "Compare the result with v1.",
      ],
    },
    {
      id: "constant-time",
      title: "Compare signatures in constant time",
      paragraphs: [
        "Use timingSafeEqual or your language's equivalent. A plain string comparison stops at the first byte that differs, which can reveal how much of a forged signature was right.",
      ],
      code: {
        label: "verify.ts",
        language: "ts",
        // biome-ignore lint/suspicious/noTemplateCurlyInString: The copied example intentionally contains a JavaScript template literal.
        code: 'import { createHmac, timingSafeEqual } from "node:crypto";\n\nconst expected = createHmac("sha256", secret).update(`${t}.${body}`).digest();\nconst valid = timingSafeEqual(expected, Buffer.from(v1, "hex"));',
      },
    },
    {
      id: "replay",
      title: "Reject old events",
      paragraphs: [
        "Refuse requests whose timestamp is more than 5 minutes old, so a captured request can't be replayed later. The SDKs use a 300 second tolerance; pass tolerance to change it.",
      ],
    },
  ],
  outline: [
    { id: "how", label: "How signing works" },
    { id: "secret", label: "Find your signing secret" },
    { id: "sdk", label: "Verify with the SDK" },
    { id: "manual", label: "Verify without the SDK" },
    { id: "constant-time", label: "Compare signatures in constant time" },
    { id: "replay", label: "Reject old events" },
  ],
  pager: {
    previous: { label: "Overview", page: "webhooks-overview" },
    next: { label: "Retries and backoff", page: "retries" },
  },
};
