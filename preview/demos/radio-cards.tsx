/**
 * RadioCards 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Package, Store, Truck, Zap } from "lucide-react";
import { RadioCards } from "../../registry/uiora/radio-cards/radio-cards";

const planOptions = [
  { value: "single", label: "One bag", description: "12 oz, whole bean", meta: "$18" },
  { value: "double", label: "Two bags", description: "Two origins each month", meta: "$34" },
  { value: "bulk", label: "Bulk", description: "5 lb for the office", meta: "$72" },
  {
    value: "decaf",
    label: "Decaf",
    description: "Swiss water process",
    meta: "$19",
    disabled: true,
    disabledReason: "Back in stock October 14",
  },
];

const deliveryOptions = [
  {
    value: "standard",
    label: "Standard",
    description: "5 to 7 business days",
    meta: "Free",
    icon: <Package size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    value: "express",
    label: "Express",
    description: "2 business days",
    meta: "$12",
    icon: <Truck size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    value: "overnight",
    label: "Overnight",
    description: "Tomorrow by 10 am",
    meta: "$29",
    icon: <Zap size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    value: "pickup",
    label: "Pickup",
    description: "Roastery on Mission St",
    meta: "Free",
    icon: <Store size={18} strokeWidth={1.75} aria-hidden="true" />,
    disabled: true,
    disabledReason: "Not available for your address",
  },
];

export function Plans() {
  const [plan, setPlan] = React.useState("double");
  const [delivery, setDelivery] = React.useState("standard");

  return (
    <div className="s-radio-cards-demo">
      <fieldset className="s-radio-cards-group">
        <legend className="s-radio-cards-legend" id="s-plan-legend">
          Plan
        </legend>
        <RadioCards
          aria-labelledby="s-plan-legend"
          name="plan"
          options={planOptions}
          value={plan}
          onValueChange={setPlan}
          minColumnWidth={200}
        />
      </fieldset>
      <fieldset className="s-radio-cards-group">
        <legend className="s-radio-cards-legend" id="s-delivery-legend">
          Delivery
        </legend>
        <RadioCards
          aria-labelledby="s-delivery-legend"
          name="delivery"
          layout="list"
          options={deliveryOptions}
          value={delivery}
          onValueChange={setDelivery}
        />
      </fieldset>
    </div>
  );
}