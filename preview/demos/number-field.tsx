/**
 * NumberField 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { NumberField } from "../../registry/uiora/number-field/number-field";

function planTotal(seats: number) {
  const total = seats * 12.5;
  return `$${Number.isInteger(total) ? total : total.toFixed(2)}`;
}

export function Seats() {
  const [seats, setSeats] = React.useState(8);
  const [guests, setGuests] = React.useState(1);
  const [status, setStatus] = React.useState("");

  return (
    <div className="s-number-preview">
      <div className="s-number-surface">
        <div className="s-number-number-field-demo">
          <NumberField
            label="Seats"
            value={seats}
            onValueChange={(next) => {
              setSeats(next);
              setStatus(`${next} ${next === 1 ? "seat" : "seats"} · ${planTotal(next)} per month`);
            }}
            min={1}
            max={10}
            suffix={seats === 1 ? " seat" : " seats"}
            scrub
            description={`${planTotal(seats)} per month, billed monthly`}
          />
          <NumberField
            label="Guest passes"
            size="sm"
            value={guests}
            onValueChange={setGuests}
            min={0}
            max={3}
            description="$4 each, up to 3 per workspace"
          />
        </div>
        <div className="s-number-status" role="status">
          {status}
        </div>
      </div>
    </div>
  );
}
