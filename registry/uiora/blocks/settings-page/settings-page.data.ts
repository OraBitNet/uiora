export type SettingsPaneId = "profile" | "notifications" | "security" | "billing";

export const settingsPanes = [
  { id: "profile", label: "Profile" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
  { id: "billing", label: "Billing" },
] as const;

export const settingsProfile = {
  name: "Emma Collins",
  title: "Product designer",
  email: "emma@northwind.studio",
  timezone: "Lisbon (GMT+1)",
  role: "Product designer · Northwind Studio",
  plan: "Team plan · Admin",
};

export const settingsTimezones = [
  { value: "lisbon", label: "Lisbon (GMT+1)" },
  { value: "london", label: "London (GMT)" },
  { value: "berlin", label: "Berlin (GMT+2)" },
  { value: "new-york", label: "New York (GMT-4)" },
  { value: "san-francisco", label: "San Francisco (GMT-7)" },
] as const;

export const settingsNotificationDefaults = {
  mentions: true,
  replies: true,
  assignments: true,
  weeklyDigest: false,
  productNews: false,
  delivery: "hourly",
};

export const settingsSecurityDefaults = {
  twoStep: true,
  newDevice: true,
  passwordless: false,
  sessionLength: "24 hours",
  auditRetention: "1 year",
};

export const settingsBillingDefaults = {
  billingEmail: "finance@northwind.studio",
  cycle: "monthly",
  plan: "Team",
  payment: "Visa ending 4242",
};

export const settingsSessionOptions = [
  { value: "8 hours", label: "8 hours" },
  { value: "24 hours", label: "24 hours" },
  { value: "7 days", label: "7 days" },
  { value: "30 days", label: "30 days" },
] as const;

export const settingsRetentionOptions = [
  { value: "90 days", label: "90 days" },
  { value: "6 months", label: "6 months" },
  { value: "1 year", label: "1 year" },
  { value: "3 years", label: "3 years" },
] as const;
