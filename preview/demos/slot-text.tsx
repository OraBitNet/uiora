import * as React from "react";
import { SlotText } from "../../registry/uiora/special/slot-text/slot-text";

export function Price() {
  const [value, setValue] = React.useState(12480);
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <SlotText value={value} format={(next) => `$${next.toLocaleString("en-US")}`} announce />
      <button type="button" onClick={() => setValue((current) => current + 1250)}>
        Add revenue
      </button>
    </div>
  );
}

export function Label() {
  const [live, setLive] = React.useState(false);
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <SlotText value={live ? "Live now" : "Coming soon"} spins={2} announce />
      <button type="button" onClick={() => setLive((current) => !current)}>
        Toggle state
      </button>
    </div>
  );
}
