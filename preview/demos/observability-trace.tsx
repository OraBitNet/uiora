import { ObservabilityTrace } from "../../registry/uiora/observability-trace/observability-trace";
import "./observability-trace.demo.css";

const spans = [
  { id: "root", name: "GET /checkout", service: "gateway", start: 0, duration: 842 },
  { id: "auth", name: "auth.verify", service: "auth", parent: "root", start: 34, duration: 46 },
  { id: "order", name: "checkout.create", service: "checkout", parent: "root", start: 80, duration: 762 },
  { id: "stock", name: "inventory.reserve", service: "inventory", parent: "order", start: 182, duration: 108 },
  { id: "stock-query", name: "SELECT stock", service: "postgres", parent: "stock", start: 207, duration: 64 },
  { id: "charge", name: "payments.charge", service: "payments", parent: "order", start: 322, duration: 520, slow: true },
  { id: "email", name: "email.send", service: "email", parent: "order", start: 746, duration: 78, error: "503" },
];

export function CheckoutTrace() {
  return (
    <div className="ot-demo">
      <ObservabilityTrace spans={spans} />
    </div>
  );
}
