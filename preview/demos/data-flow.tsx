/** Preview-only demo for DataFlow; not part of the registry files. */
import { Building2, Hash, LayoutDashboard, Table2, Zap } from "lucide-react";
import { DataFlow } from "../../registry/uiora/data-flow/data-flow";
import "./data-flow.demo.css";

const sources = [
  { id: "app", label: "App", meta: "Web and iOS", icon: <Table2 strokeWidth={1.7} />, detail: "Product events from the web and iOS clients." },
  { id: "database", label: "Database", meta: "Supabase", icon: <Zap strokeWidth={1.7} style={{ color: "var(--tone-green)" }} />, detail: "Order and inventory rows captured by change data capture." },
  { id: "events", label: "Events", meta: "Stripe webhooks", icon: <span style={{ display: "grid", width: "16px", height: "16px", placeItems: "center", borderRadius: "50%", background: "var(--tone-violet)", color: "var(--background)", fontSize: "var(--text-xs)", fontWeight: 600, lineHeight: 1 }}>S</span>, detail: "Signed payment and subscription webhooks." },
];

const destinations = [
  { id: "warehouse", label: "Warehouse", meta: "Every record", icon: <Building2 strokeWidth={1.7} />, detail: "The durable analytical store for every accepted record." },
  { id: "dashboard", label: "Dashboard", meta: "Live metrics", icon: <LayoutDashboard strokeWidth={1.7} />, detail: "A rolling view of activation, revenue and retention." },
  { id: "alerts", label: "Alerts", meta: "Slack", icon: <Hash strokeWidth={1.7} style={{ color: "var(--tone-teal)" }} />, detail: "Anomalies routed to the on-call channel within seconds." },
];

export function PipelineOverview() {
  return (
    <div className="data-flow-demo">
      <DataFlow
        sources={sources}
        destinations={destinations}
        core={{ label: "Transform", detail: "Validate, enrich, route", countLabel: "processed", startCount: 12479 }}
      />
    </div>
  );
}
