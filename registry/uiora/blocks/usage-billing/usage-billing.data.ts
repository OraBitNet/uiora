export interface BillingPeriod {
  label: string;
  start: string;
  days: number;
  today: number;
}

export type MeterKind = "requests" | "storage" | "minutes" | "seats";

export interface Meter {
  id: string;
  name: string;
  kind: MeterKind;
  used: number;
  limit: number;
  overage: number;
  overageUnit: string;
}

export interface Plan {
  id: string;
  name: string;
  monthly: number;
  limits: Record<string, number>;
  perks: string[];
}

export interface SpendAlert {
  id: string;
  amount: number;
  email: boolean;
  slack: boolean;
  sent?: string;
}

export interface Invoice {
  id: string;
  name: string;
  number: string;
  issued: string;
  amount: number;
  status: "paid" | "refunded" | "failed";
}

export interface PaymentMethod {
  brand: string;
  last4: string;
  expires: string;
}

export const usageBillingPeriod: BillingPeriod = {
  label: "Sep 1 to Sep 30",
  start: "Sep 1",
  days: 30,
  today: 24,
};

export const usageBillingDaily: number[] = [
  52.2, 41.6, 44.1, 46.8, 40.3, 42.9, 47.2, 45.5, 43.8, 49.6, 41.1, 46.3,
  48.4, 42.7, 45.9, 51.2, 42.8, 52.6, 57.8, 62.1, 47.5, 55.9, 68.4, 68.1,
];

export const usageBillingMeters: Meter[] = [
  {
    id: "api",
    name: "API requests",
    kind: "requests",
    used: 8_420_000,
    limit: 10_000_000,
    overage: 2,
    overageUnit: "million",
  },
  {
    id: "bandwidth",
    name: "Bandwidth",
    kind: "storage",
    used: 1840,
    limit: 2000,
    overage: 0.08,
    overageUnit: "GB",
  },
  {
    id: "minutes",
    name: "Build minutes",
    kind: "minutes",
    used: 3120,
    limit: 6000,
    overage: 0.01,
    overageUnit: "minute",
  },
  {
    id: "functions",
    name: "Function invocations",
    kind: "requests",
    used: 21_400_000,
    limit: 50_000_000,
    overage: 0.6,
    overageUnit: "million",
  },
  {
    id: "seats",
    name: "Seats",
    kind: "seats",
    used: 18,
    limit: 20,
    overage: 19,
    overageUnit: "seat",
  },
];

export const usageBillingPlans: Plan[] = [
  {
    id: "pro",
    name: "Pro",
    monthly: 249,
    limits: {
      api: 10_000_000,
      bandwidth: 2000,
      minutes: 6000,
      functions: 50_000_000,
      seats: 20,
    },
    perks: [],
  },
  {
    id: "scale",
    name: "Scale",
    monthly: 499,
    limits: {
      api: 25_000_000,
      bandwidth: 5000,
      minutes: 12_000,
      functions: 150_000_000,
      seats: 50,
    },
    perks: ["25M API requests", "5 TB bandwidth", "12,000 build minutes", "Priority support"],
  },
];

export const usageBillingAlerts: SpendAlert[] = [
  { id: "warning", amount: 1000, email: true, slack: true, sent: "Sep 22" },
  { id: "forecast", amount: 1500, email: true, slack: true },
];

export const usageBillingInvoices: Invoice[] = [
  { id: "aug", name: "August 2026", number: "NW-2026-008", issued: "Sep 1", amount: 1742.18, status: "paid" },
  { id: "jul", name: "July 2026", number: "NW-2026-007", issued: "Aug 1", amount: 1618.4, status: "paid" },
  { id: "jun", name: "June 2026", number: "NW-2026-006", issued: "Jul 1", amount: 1480.07, status: "paid" },
  { id: "may", name: "May 2026", number: "NW-2026-005", issued: "Jun 1", amount: 1302.55, status: "refunded" },
  { id: "apr", name: "April 2026", number: "NW-2026-004", issued: "May 1", amount: 1211.9, status: "paid" },
];

export const usageBillingPayment: PaymentMethod = {
  brand: "Visa",
  last4: "4242",
  expires: "09/29",
};
