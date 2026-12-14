/**
 * JsonViewer 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { JsonViewer } from "../../registry/uiora/json-viewer/json-viewer";

const event = {
  id: "evt_9f2c41d8",
  type: "invoice.paid",
  createdAt: "2026-12-11T09:24:18Z",
  data: {
    invoiceId: "inv_0284",
    amount: 531400,
    currency: "usd",
    customer: {
      id: "cus_71fa",
      name: "Northwind Labs",
      email: "billing@northwind.dev",
    },
    lines: [
      { sku: "seat-annual", quantity: 20, amount: 360000 },
      { sku: "seat-monthly", quantity: 4, amount: 92000 },
      { sku: "storage-1tb", quantity: 2, amount: 18000 },
      { sku: "support-priority", quantity: 1, amount: 24000 },
      { sku: "api-overage", quantity: 3, amount: 6900 },
      { sku: "sso-addon", quantity: 1, amount: 12000 },
      { sku: "audit-log", quantity: 1, amount: 8000 },
      { sku: "sandbox-workspace", quantity: 2, amount: 6000 },
      { sku: "onboarding-session", quantity: 1, amount: 4500 },
    ],
  },
};

export function EventPayload() {
  return (
    <div className="s-tables-json">
      <JsonViewer data={event} rootName="event" defaultExpandDepth={2} maxHeight={360} />
    </div>
  );
}
