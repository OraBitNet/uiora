export type SpendChannelId = "email" | "slack" | "pagerduty";

export interface SpendAlertSettings {
  budget: number;
  threshold: number;
  channels: Record<SpendChannelId, boolean>;
  hardStop: boolean;
}

export interface SpendAlertPeriod {
  label: string;
  short: string;
  day: number;
  days: number;
  resetsOn: string;
}

export const spendAlertDefaults: SpendAlertSettings = {
  budget: 5000,
  threshold: 80,
  channels: { email: true, slack: true, pagerduty: false },
  hardStop: false,
};

export const spendAlertPeriod: SpendAlertPeriod = {
  label: "October",
  short: "Oct",
  day: 27,
  days: 31,
  resetsOn: "Nov 1",
};

export const spendAlertFixture = {
  title: "Spend alerts",
  project: "Production",
  scope: "Model API usage",
  spend: 3412.8,
  appName: "Acme Billing",
  lastSaved: "Last edited Oct 24 by Maya Chen",
  destinations: {
    email: "finance@acme.com",
    slack: "#eng-spend",
    pagerduty: "Platform on-call",
  },
};

export const spendAlertChannels: Array<{
  id: SpendChannelId;
  label: string;
  hint?: string;
}> = [
  { id: "email", label: "Email" },
  { id: "slack", label: "Slack" },
  { id: "pagerduty", label: "PagerDuty", hint: "at 100%" },
];
