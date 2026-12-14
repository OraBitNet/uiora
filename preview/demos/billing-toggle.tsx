/**
 * BillingToggle 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BillingPrice,
  BillingToggle,
} from "../../registry/uiora/billing-toggle/billing-toggle";

const plans = [
  { name: "Solo", detail: "One person, every device", monthly: 10, yearly: 8 },
  { name: "Team", detail: "Shared spaces for up to 20", monthly: 20, yearly: 16 },
  { name: "Company", detail: "SSO, audit log, and admin roles", monthly: 40, yearly: 32 },
];

const options = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "Saving 20%" },
];

export function Plans() {
  const reduced = useReducedMotion();
  const [period, setPeriod] = React.useState("yearly");
  const yearly = period === "yearly";

  return (
    <div className="s-billing-card">
      <div className="s-billing-head">
        <h3 className="s-billing-title">Plans</h3>
        <BillingToggle
          value={period}
          onValueChange={setPeriod}
          options={options}
        />
      </div>
      <ul className="s-billing-plans">
        {plans.map((plan) => (
          <li className="s-billing-plan" key={plan.name}>
            <div className="s-billing-copy">
              <span className="s-billing-name">{plan.name}</span>
              <span className="s-billing-detail">{plan.detail}</span>
            </div>
            <div className="s-billing-price-cell">
              <BillingPrice
                className="s-billing-price"
                amount={yearly ? plan.yearly : plan.monthly}
                was={yearly ? plan.monthly : undefined}
                period="/ mo"
              />
              <span className="s-billing-note">
                <AnimatePresence initial={false} mode="wait">
                  <motion.span
                    key={yearly ? "yearly" : "monthly"}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: reduced ? 0 : 0.16 }}
                  >
                    {yearly
                      ? `$${plan.yearly * 12} billed yearly`
                      : "Billed monthly"}
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}