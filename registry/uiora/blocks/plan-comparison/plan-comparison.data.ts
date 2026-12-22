import { Building2, Check, Clock, Download, Folder, Lock, Mail, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type Plan = "team" | "studio";
export type Billing = "monthly" | "yearly";

export interface PlanFeature {
  icon: LucideIcon;
  label: string;
  team: string;
  studio: string;
  /** True when both plans include the feature, so it can be hidden by "Differences only". */
  shared?: boolean;
}

export const planFeatures: PlanFeature[] = [
  { icon: Folder, label: "Active projects", team: "Unlimited", studio: "Unlimited", shared: true },
  { icon: Building2, label: "Shared workspaces", team: "1 workspace", studio: "Unlimited" },
  { icon: Users, label: "Guest reviewers", team: "5 per project", studio: "Unlimited" },
  { icon: Clock, label: "Version history", team: "30 days", studio: "Unlimited" },
  { icon: Check, label: "Approval flows", team: "Not included", studio: "Included" },
  { icon: Lock, label: "Custom roles", team: "Not included", studio: "Included" },
  { icon: Download, label: "Source exports", team: "Included", studio: "Included", shared: true },
  { icon: Mail, label: "Support", team: "Email", studio: "Priority email" },
];

export const planPricing: Record<Plan, Record<Billing, number>> = {
  team: { monthly: 13, yearly: 10 },
  studio: { monthly: 27, yearly: 22 },
};
