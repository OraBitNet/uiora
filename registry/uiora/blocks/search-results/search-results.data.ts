export type SearchResultKind = "doc" | "person" | "file";

export type SearchTeam = {
  id: string;
  label: string;
};

type SearchResultBase = {
  id: string;
  team: string;
  updated: string;
};

export type SearchDocResult = SearchResultBase & {
  kind: "doc";
  title: string;
  path: string;
  snippet: string;
  body: string[];
  author: string;
  readMinutes: number;
};

export type SearchPersonResult = SearchResultBase & {
  kind: "person";
  person: string;
  title: string;
  role: string;
  snippet: string;
  email: string;
  location: string;
  owns: string;
  photo?: string;
};

export type SearchFileResult = SearchResultBase & {
  kind: "file";
  title: string;
  ext: string;
  size: string;
  snippet: string;
  owner: string;
  photo?: string;
  pages?: number;
};

export type SearchResult = SearchDocResult | SearchPersonResult | SearchFileResult;

export const searchTeams: SearchTeam[] = [
  { id: "customer-success", label: "Customer success" },
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
  { id: "growth", label: "Growth" },
  { id: "operations", label: "Operations" },
  { id: "finance", label: "Finance" },
];

export const searchRecentSearches = ["onboarding", "Lisbon offsite", "pricing page", "Marcus"];

export const searchSuggestedSearches = [
  "roadmap",
  "brand guidelines",
  "invoice template",
  "hiring plan",
];

export const searchResults: SearchResult[] = [
  {
    kind: "doc",
    id: "doc-onboarding-playbook",
    team: "customer-success",
    updated: "2026-09-22",
    title: "Customer onboarding playbook",
    path: "Customer success / Playbooks",
    snippet:
      "Every new enterprise account gets a named lead for the first 30 days. The onboarding call covers workspace setup, SSO, and the first import.",
    body: [
      "Every new enterprise account gets a named lead for the first 30 days. The onboarding call covers workspace setup, SSO, and the first import.",
      "By day 14 the account should have three active teams. If it does not, the lead books a second onboarding session and loops in solutions engineering.",
      "Close the onboarding phase with a short review: what the team shipped, where they got stuck, and who owns the account from here.",
    ],
    author: "Hannah Walsh",
    readMinutes: 6,
  },
  {
    kind: "file",
    id: "file-onboarding-flow",
    team: "design",
    updated: "2026-09-18",
    title: "Onboarding flow v3.fig",
    ext: "Figma",
    size: "18.2 MB",
    snippet:
      "Frames: Welcome, Invite your team, Connect Slack, First project. The onboarding checklist moves into the sidebar.",
    owner: "Emma Collins",
  },
  {
    kind: "doc",
    id: "doc-eng-onboarding",
    team: "engineering",
    updated: "2026-08-30",
    title: "Onboarding checklist for new engineers",
    path: "Engineering / Handbook",
    snippet:
      "Your first week: get repo access, run the app locally, ship a small fix, and pair with your onboarding buddy on a production deploy.",
    body: [
      "Your first week: get repo access, run the app locally, ship a small fix, and pair with your onboarding buddy on a production deploy.",
      "Every task has an owner and a short walkthrough. If anything blocks you for more than half a day, flag it in the engineering channel.",
    ],
    author: "Nathan Cole",
    readMinutes: 4,
  },
  {
    kind: "file",
    id: "file-onboarding-metrics",
    team: "growth",
    updated: "2026-09-12",
    title: "Q3 onboarding metrics.xlsx",
    ext: "Spreadsheet",
    size: "412 KB",
    snippet:
      "Activation rose from 41% to 48% after the new onboarding checklist. Time to first project fell to 2.3 days.",
    owner: "Chloe Nguyen",
  },
  {
    kind: "file",
    id: "file-onboarding-walkthrough",
    team: "customer-success",
    updated: "2026-03-11",
    title: "Admin onboarding walkthrough.mp4",
    ext: "Video",
    size: "248 MB",
    snippet:
      "A 12 minute recording of the admin console: roles, SSO, audit log, and billing. Used in every onboarding call.",
    owner: "Jordan Reyes",
  },
  {
    kind: "doc",
    id: "doc-onboarding-emails",
    team: "growth",
    updated: "2026-07-19",
    title: "Onboarding email sequence",
    path: "Growth / Lifecycle",
    snippet:
      "Five emails over 14 days. Each one points to a single next step, and the sequence stops as soon as the workspace is active.",
    body: [
      "Five emails over 14 days. Each one points to a single next step, and the sequence stops as soon as the workspace is active.",
      "The first two messages focus on the onboarding checklist and inviting a teammate. Product tips follow only after activation.",
    ],
    author: "Ava Mitchell",
    readMinutes: 3,
  },
  {
    kind: "person",
    id: "person-hannah",
    team: "customer-success",
    updated: "2026-09-21",
    person: "Hannah Walsh",
    title: "Customer success lead",
    role: "Enterprise onboarding",
    snippet:
      "Leads onboarding for enterprise accounts in Europe. Ask about SSO rollouts, data imports, and renewal health.",
    email: "hannah@northwind.co",
    location: "Dublin",
    owns: "42 docs and files",
    photo: "/media/people/hannah-walsh.svg",
  },
  {
    kind: "person",
    id: "person-chloe",
    team: "growth",
    updated: "2026-09-19",
    person: "Chloe Nguyen",
    title: "Data analyst",
    role: "Activation analytics",
    snippet:
      "Owns the activation dashboards and the weekly onboarding funnel report. Happy to pull numbers for any experiment.",
    email: "chloe@northwind.co",
    location: "Toronto",
    owns: "27 docs and files",
    photo: "/media/people/chloe-nguyen.svg",
  },
  {
    kind: "file",
    id: "file-welcome-kit",
    team: "operations",
    updated: "2026-06-04",
    title: "Welcome kit for new hires.pdf",
    ext: "PDF",
    size: "3.1 MB",
    pages: 14,
    snippet:
      "Page 2: What to expect in your first week, from laptop setup to your onboarding lunch with the team.",
    owner: "Sofia Ramirez",
  },
  {
    kind: "doc",
    id: "doc-hiring-plan",
    team: "operations",
    updated: "2026-09-05",
    title: "2027 hiring plan",
    path: "People / Planning",
    snippet:
      "Twelve roles next year, most in engineering and customer success. Each hiring manager owns a scorecard and an onboarding plan.",
    body: [
      "Twelve roles next year, most in engineering and customer success. Each hiring manager owns a scorecard and an onboarding plan.",
      "The plan keeps a small buffer for backfills and reviews every quarter against the product roadmap.",
    ],
    author: "Diane Foster",
    readMinutes: 5,
  },
  {
    kind: "person",
    id: "person-mateo",
    team: "engineering",
    updated: "2026-08-30",
    person: "Mateo Alvarez",
    title: "Mobile engineer",
    role: "Offline mode",
    snippet:
      "Working on offline mode for the mobile apps. Previously built the onboarding screens on iOS.",
    email: "mateo@northwind.co",
    location: "Madrid",
    owns: "16 docs and files",
    photo: "/media/people/mateo-alvarez.svg",
  },
  {
    kind: "doc",
    id: "doc-lisbon-agenda",
    team: "operations",
    updated: "2026-09-20",
    title: "Lisbon offsite agenda",
    path: "Operations / Events",
    snippet:
      "Three days in Lisbon, 14 to 16 October. Day one is planning, day two is team time, day three is a walk to Belém and dinner.",
    body: [
      "Three days in Lisbon, 14 to 16 October. Day one is planning, day two is team time, day three is a walk to Belém and dinner.",
      "The whole team stays near Baixa. Sessions start at 9:30 each morning, with the afternoons kept open for workshops and pair work.",
      "Bring a short update on your team's quarter. Travel, lodging, and the group dinner are booked by operations.",
    ],
    author: "Sofia Ramirez",
    readMinutes: 4,
  },
  {
    kind: "file",
    id: "file-lisbon-rooftops",
    team: "operations",
    updated: "2026-08-14",
    title: "Lisbon rooftops.jpg",
    ext: "Image",
    size: "4.8 MB",
    snippet:
      "Venue scouting photo from the Lisbon offsite trip, taken from the Graça viewpoint.",
    owner: "Sofia Ramirez",
    photo: "/media/photos/sea-at-dusk.jpg",
  },
  {
    kind: "person",
    id: "person-sofia",
    team: "operations",
    updated: "2026-09-20",
    person: "Sofia Ramirez",
    title: "Operations lead",
    role: "Travel and offices",
    snippet:
      "Runs travel, offices, and the Lisbon offsite. Send questions about flights and hotels here.",
    email: "sofia@northwind.co",
    location: "Lisbon",
    owns: "31 docs and files",
    photo: "/media/people/sofia-ramirez.svg",
  },
  {
    kind: "file",
    id: "file-lisbon-tram",
    team: "operations",
    updated: "2026-08-14",
    title: "Tram 28 route.jpg",
    ext: "Image",
    size: "3.9 MB",
    snippet: "Photo for the offsite guide: the tram route from the hotel to the venue.",
    owner: "Sofia Ramirez",
    photo: "/media/photos/terracotta-waves.jpg",
  },
];
