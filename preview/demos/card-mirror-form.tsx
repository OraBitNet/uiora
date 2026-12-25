/**
 * CardMirrorForm 演示（预览专用，不进 registry files）。
 */
import { CardMirrorForm } from "../../registry/uiora/card-mirror-form/card-mirror-form";

export function CardMirrorFormDemo() {
  return (
    <div style={{ width: "min(100%, 744px)", display: "grid", gap: "24px" }}>
      <CardMirrorForm
        title="Pay Northwind Studio"
        issuer="Fieldnote"
        submitLabel="Pay $48.00"
        namePlaceholder="Jordan Hayes"
        onSubmit={async () => {
          await new Promise(resolve => setTimeout(resolve, 1200));
        }}
        testCards={[
          { label: "Visa", number: "4242 4242 4242 4242", name: "Maya Chen", expiry: "12/29", cvc: "123" },
          { label: "Mastercard", number: "5555 5555 5555 4444", name: "Leo Park", expiry: "08/30", cvc: "884" },
          { label: "Amex", number: "3782 822463 10005", name: "Ava Mitchell", expiry: "03/31", cvc: "7373" },
          { label: "Discover", number: "6011 1111 1111 1117", name: "Noah Kim", expiry: "05/30", cvc: "123" },
        ]}
      />
      <p style={{ margin: 0, justifySelf: "center", color: "var(--text-secondary)", fontSize: "var(--text-sm)" }}>
        Test cards only. No charge.
      </p>
    </div>
  );
}
