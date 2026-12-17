export interface BillingPlan {
  id: string;
  name: string;
  monthly: number;
  seats: string;
  apiCalls: string;
  storage: string;
  description: string;
}

export const billingPlans: BillingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    monthly: 99,
    seats: "5 seats",
    apiCalls: "250K API calls",
    storage: "25 GB",
    description: "For small teams finding their rhythm.",
  },
  {
    id: "growth",
    name: "Growth",
    monthly: 199,
    seats: "15 seats",
    apiCalls: "1M API calls",
    storage: "100 GB",
    description: "For growing teams shipping every week.",
  },
  {
    id: "scale",
    name: "Scale",
    monthly: 399,
    seats: "40 seats",
    apiCalls: "5M API calls",
    storage: "500 GB",
    description: "For larger teams with heavier usage.",
  },
];

export const billingAccount = {
  workspace: "Fieldnote Labs workspace",
  plan: "Growth",
  renews: "Oct 14, 2026",
  price: 199,
  facts: "15 seats · 1M API calls · 100 GB",
  periodLabel: "Sep 14 – Oct 13",
  recipient: "Emma Collins",
};

export interface BillingMeterData {
  id: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
  format: "integer" | "decimal";
  remaining: string;
  near?: boolean;
}

export const billingMeters: BillingMeterData[] = [
  { id: "seats", label: "Seats", used: 12, limit: 15, unit: "", format: "integer", remaining: "3 seats left" },
  {
    id: "api",
    label: "API calls",
    used: 912480,
    limit: 1000000,
    unit: "",
    format: "integer",
    remaining: "87,520 calls left",
    near: true,
  },
  {
    id: "storage",
    label: "Storage",
    used: 38.4,
    limit: 100,
    unit: "GB",
    format: "decimal",
    remaining: "61.6 GB left",
  },
];

export const billingPayment = {
  kind: "Business",
  holder: "Fieldnote Labs",
  last4: "7719",
  expires: "04/28",
};

export interface BillingInvoice {
  id: string;
  title: string;
  detail: string;
  amount: number;
  date: string;
  status: "paid" | "failed" | "due";
}

export const billingInvoices: BillingInvoice[] = [
  {
    id: "growth-oct",
    title: "Growth plan",
    detail: "Sep 14 – Oct 13",
    amount: 199,
    date: "Sep 14, 2026",
    status: "paid",
  },
  {
    id: "retention",
    title: "Log retention add-on",
    detail: "Card declined by the bank",
    amount: 36,
    date: "Sep 3, 2026",
    status: "failed",
  },
  {
    id: "workshop",
    title: "Onboarding workshop",
    detail: "Bank transfer, due Sep 27",
    amount: 600,
    date: "Aug 28, 2026",
    status: "due",
  },
  {
    id: "growth-aug",
    title: "Growth plan",
    detail: "Aug 14 – Sep 13",
    amount: 199,
    date: "Aug 14, 2026",
    status: "paid",
  },
];
