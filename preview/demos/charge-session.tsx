/** Preview-only demo for ChargeSession; not part of the registry files. */
import { ChargeSession } from "../../registry/uiora/charge-session/charge-session";
import "./charge-session.demo.css";

export function DepotCharger() {
  return (
    <div className="charge-session-demo">
      <ChargeSession
        title="Fast charger 4"
        location="Harbor Street hub, 150 kW"
        capacity={80}
        maxPower={150}
        startCharge={34}
        defaultLimit={80}
        taperAt={78}
        rate={0.42}
        speed={0.69}
        currency="USD"
        locale="en-US"
        onLimitChange={() => undefined}
      />
    </div>
  );
}
