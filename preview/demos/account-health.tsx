/** Preview-only demo for AccountHealth; not part of the registry files. */
import { AccountHealth } from "../../registry/uiora/ai/account-health/account-health";

export function AccountHealthDemo() {
  return (
    <AccountHealth
      asOf="2026-10-27T00:00:00Z"
      className="account-health-demo"
    />
  );
}

