export interface SettingsSection {
  id: string;
  label: string;
  description: string;
}

export type SettingKind = "switch" | "segmented" | "select" | "text";

export interface SettingOption {
  value: string;
  label: string;
}

export interface SettingDefinition {
  id: string;
  section: string;
  label: string;
  description: string;
  kind: SettingKind;
  options?: SettingOption[];
  keywords?: string[];
  placeholder?: string;
  prefix?: string;
  required?: boolean;
}

export const settingsSections: SettingsSection[] = [
  { id: "general", label: "General", description: "Name, address, and regional defaults for Northwind Studio." },
  { id: "appearance", label: "Appearance", description: "How the app looks for you on this device." },
  { id: "notifications", label: "Notifications", description: "Choose what reaches you and how often." },
  { id: "security", label: "Security", description: "Sign in rules and session policy for everyone." },
  { id: "members", label: "Members", description: "Who can join and what new people can do." },
  { id: "billing", label: "Billing", description: "Where invoices go and how they are issued." },
];

export const settingDefinitions: SettingDefinition[] = [
  {
    id: "workspaceName",
    section: "general",
    label: "Workspace name",
    description: "Shown in the sidebar, invites, and emails.",
    kind: "text",
    keywords: ["name", "company", "brand"],
    required: true,
  },
  {
    id: "workspaceUrl",
    section: "general",
    label: "Workspace URL",
    description: "Changing it breaks old links for 30 days.",
    kind: "text",
    keywords: ["url", "domain", "address", "slug"],
    prefix: "app.fieldnote.dev/",
    required: true,
  },
  {
    id: "language",
    section: "general",
    label: "Language",
    description: "Used for dates, numbers, and interface text.",
    kind: "select",
    keywords: ["locale", "language", "english"],
    options: [
      { value: "en-GB", label: "English (UK)" },
      { value: "en-US", label: "English (US)" },
      { value: "de-DE", label: "Deutsch" },
      { value: "fr-FR", label: "Français" },
      { value: "pt-PT", label: "Português" },
    ],
  },
  {
    id: "timezone",
    section: "general",
    label: "Time zone",
    description: "Due dates and digests follow this zone.",
    kind: "select",
    keywords: ["time", "zone", "clock", "region"],
    options: [
      { value: "lisbon", label: "Lisbon (GMT+1)" },
      { value: "london", label: "London (GMT)" },
      { value: "berlin", label: "Berlin (GMT+2)" },
      { value: "new-york", label: "New York (GMT-4)" },
      { value: "san-francisco", label: "San Francisco (GMT-7)" },
    ],
  },
  {
    id: "weekStart",
    section: "general",
    label: "Week starts on",
    description: "Affects calendars and weekly reports.",
    kind: "segmented",
    keywords: ["calendar", "week", "monday", "sunday"],
    options: [
      { value: "sunday", label: "Sunday" },
      { value: "monday", label: "Monday" },
    ],
  },
  {
    id: "theme",
    section: "appearance",
    label: "Theme",
    description: "Match the system or pick one.",
    kind: "segmented",
    keywords: ["dark mode", "light", "system", "appearance", "color"],
    options: [
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
      { value: "system", label: "System" },
    ],
  },
  {
    id: "density",
    section: "appearance",
    label: "Density",
    description: "Compact fits more rows in lists and tables.",
    kind: "segmented",
    keywords: ["spacing", "compact", "comfortable", "layout"],
    options: [
      { value: "comfortable", label: "Comfortable" },
      { value: "compact", label: "Compact" },
    ],
  },
  {
    id: "textSize",
    section: "appearance",
    label: "Text size",
    description: "Scales text across the app.",
    kind: "select",
    keywords: ["font", "size", "accessibility", "zoom"],
    options: [
      { value: "small", label: "Small" },
      { value: "default", label: "Default" },
      { value: "large", label: "Large" },
    ],
  },
  {
    id: "sidebarCounts",
    section: "appearance",
    label: "Sidebar counts",
    description: "Show unread counts beside each view.",
    kind: "switch",
    keywords: ["badges", "unread", "sidebar"],
  },
  {
    id: "interfaceMotion",
    section: "appearance",
    label: "Interface motion",
    description: "Turn off to swap movement for fades.",
    kind: "switch",
    keywords: ["animation", "motion", "accessibility", "reduced motion"],
  },
  {
    id: "mentions",
    section: "notifications",
    label: "Mentions",
    description: "When someone @mentions you or your team.",
    kind: "switch",
    keywords: ["mention", "alert", "notify"],
  },
  {
    id: "assignments",
    section: "notifications",
    label: "Assigned to me",
    description: "New issues and reviews that land on you.",
    kind: "switch",
    keywords: ["assigned", "tasks", "issues", "reviews"],
  },
  {
    id: "failedDeploys",
    section: "notifications",
    label: "Failed deploys",
    description: "Builds that fail on a branch you own.",
    kind: "switch",
    keywords: ["deploy", "build", "ci", "failure", "release"],
  },
  {
    id: "weeklyDigest",
    section: "notifications",
    label: "Weekly digest",
    description: "A Monday summary of what shipped.",
    kind: "switch",
    keywords: ["digest", "weekly", "email", "summary"],
  },
  {
    id: "emailDelivery",
    section: "notifications",
    label: "Email delivery",
    description: "Batch emails to cut down on noise.",
    kind: "select",
    keywords: ["email", "frequency", "digest", "batch"],
    options: [
      { value: "instant", label: "Instant" },
      { value: "hourly", label: "Hourly digest" },
      { value: "daily", label: "Daily digest" },
    ],
  },
  {
    id: "twoStep",
    section: "security",
    label: "Require two-step sign in",
    description: "Everyone adds an authenticator app or key.",
    kind: "switch",
    keywords: ["2fa", "two factor", "authenticator", "mfa", "sign in"],
  },
  {
    id: "saml",
    section: "security",
    label: "Enforce SAML single sign-on",
    description: "Members sign in through Okta only.",
    kind: "switch",
    keywords: ["sso", "saml", "okta", "single sign on"],
  },
  {
    id: "sessionLength",
    section: "security",
    label: "Session length",
    description: "Idle people are signed out after this.",
    kind: "select",
    keywords: ["session", "timeout", "logout", "idle"],
    options: [
      { value: "8h", label: "8 hours" },
      { value: "24h", label: "24 hours" },
      { value: "7d", label: "7 days" },
      { value: "30d", label: "30 days" },
    ],
  },
  {
    id: "ipAllowlist",
    section: "security",
    label: "IP allowlist",
    description: "Only office and VPN addresses can sign in.",
    kind: "switch",
    keywords: ["ip", "network", "vpn", "allowlist", "security"],
  },
  {
    id: "auditRetention",
    section: "security",
    label: "Audit log retention",
    description: "How long sign ins and changes are kept.",
    kind: "select",
    keywords: ["audit", "log", "retention", "compliance"],
    options: [
      { value: "90d", label: "90 days" },
      { value: "1y", label: "1 year" },
      { value: "3y", label: "3 years" },
    ],
  },
  {
    id: "defaultRole",
    section: "members",
    label: "Default role",
    description: "Given to everyone who joins by invite link.",
    kind: "select",
    keywords: ["role", "member", "permissions", "access"],
    options: [
      { value: "viewer", label: "Viewer" },
      { value: "member", label: "Member" },
      { value: "editor", label: "Editor" },
    ],
  },
  {
    id: "whoCanInvite",
    section: "members",
    label: "Who can invite",
    description: "Admins approve requests from everyone else.",
    kind: "segmented",
    keywords: ["invite", "members", "admin", "access"],
    options: [
      { value: "admins", label: "Admins" },
      { value: "everyone", label: "Everyone" },
    ],
  },
  {
    id: "guestAccess",
    section: "members",
    label: "Guest access",
    description: "Guests see only projects shared with them.",
    kind: "switch",
    keywords: ["guest", "external", "access", "share"],
  },
  {
    id: "allowedDomains",
    section: "members",
    label: "Allowed email domains",
    description: "People with these addresses join without an invite.",
    kind: "text",
    keywords: ["domain", "email", "invite", "signup"],
  },
  {
    id: "billingEmail",
    section: "billing",
    label: "Billing email",
    description: "Receipts and payment alerts go here.",
    kind: "text",
    keywords: ["invoice", "receipt", "finance", "email"],
    required: true,
  },
  {
    id: "currency",
    section: "billing",
    label: "Invoice currency",
    description: "Applies from the next billing period.",
    kind: "select",
    keywords: ["currency", "euro", "usd", "invoice"],
    options: [
      { value: "eur", label: "Euro (EUR)" },
      { value: "usd", label: "US Dollar (USD)" },
      { value: "gbp", label: "British Pound (GBP)" },
    ],
  },
  {
    id: "spendAlerts",
    section: "billing",
    label: "Spend alerts",
    description: "Email admins at 80% of the monthly budget.",
    kind: "switch",
    keywords: ["spend", "budget", "alert", "billing"],
  },
  {
    id: "vatNumber",
    section: "billing",
    label: "VAT number",
    description: "Printed on every invoice.",
    kind: "text",
    keywords: ["vat", "tax", "invoice", "company"],
  },
];

export const savedSettings: Record<string, string | boolean> = {
  workspaceName: "Northwind Studio",
  workspaceUrl: "northwind",
  language: "en-GB",
  timezone: "lisbon",
  weekStart: "monday",
  theme: "system",
  density: "comfortable",
  textSize: "default",
  sidebarCounts: true,
  interfaceMotion: true,
  mentions: true,
  assignments: true,
  failedDeploys: true,
  weeklyDigest: false,
  emailDelivery: "hourly",
  twoStep: true,
  saml: false,
  sessionLength: "24h",
  ipAllowlist: false,
  auditRetention: "1y",
  defaultRole: "member",
  whoCanInvite: "admins",
  guestAccess: true,
  allowedDomains: "northwind.studio",
  billingEmail: "finance@northwind.studio",
  currency: "eur",
  spendAlerts: true,
  vatNumber: "PT 516 283 947",
};

export const suggestedSettingIds = ["theme", "sessionLength", "billingEmail", "workspaceName", "saml"];
