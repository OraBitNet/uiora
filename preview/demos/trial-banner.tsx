import * as React from "react";
import { TrialBanner } from "../../registry/uiora/trial-banner/trial-banner";
import "./trial-banner.demo.css";

type Variant = "banner" | "card" | "pill";
type DayOption = "active" | "warning" | "expired";

const variants: Array<{ id: Variant; label: string }> = [
  { id: "banner", label: "Banner" },
  { id: "card", label: "Card" },
  { id: "pill", label: "Pill" },
];

const dayOptions: Array<{ id: DayOption; label: string; days: number }> = [
  { id: "active", label: "9 days", days: 9 },
  { id: "warning", label: "2 days", days: 2 },
  { id: "expired", label: "Expired", days: 0 },
];

function selectByKey(event: React.KeyboardEvent<HTMLDivElement>) {
  const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index === -1) return;
  const next = event.key === "ArrowRight" || event.key === "ArrowDown";
  const previous = event.key === "ArrowLeft" || event.key === "ArrowUp";
  if (!next && !previous && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();
  const target =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (index + (next ? 1 : -1) + buttons.length) % buttons.length;
  buttons[target]?.focus();
  buttons[target]?.click();
}

export function TrialEnding() {
  const [variant, setVariant] = React.useState<Variant>("banner");
  const [dayOption, setDayOption] = React.useState<DayOption>("active");
  const days = dayOptions.find((option) => option.id === dayOption)?.days ?? 9;

  return (
    <div className="trial-banner-demo">
      <div className="trial-banner-demo-toolbar">
        <fieldset
          className="trial-banner-demo-segment"
          onKeyDown={selectByKey}
        >
          <legend className="trial-banner-demo-legend">Trial banner variant</legend>
          {variants.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={variant === item.id}
              onClick={() => setVariant(item.id)}
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        <fieldset
          className="trial-banner-demo-segment"
          onKeyDown={selectByKey}
        >
          <legend className="trial-banner-demo-legend">Trial remaining</legend>
          {dayOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={dayOption === option.id}
              onClick={() => setDayOption(option.id)}
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="trial-banner-demo-stage">
        <div className="trial-banner-demo-component" key={`${variant}-${dayOption}`}>
          <TrialBanner
            variant={variant}
            daysLeft={days}
            trialDays={14}
            workspace="Northwind"
            lossSummary="Okta SSO and 12 seats"
          />
        </div>
      </div>
    </div>
  );
}
