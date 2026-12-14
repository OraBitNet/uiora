/**
 * ToastStack 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  CreditCard,
  Database,
  Rocket,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import {
  ToastStack,
  ToastStackProvider,
  useToastStack,
} from "../../registry/uiora/toast-stack/toast-stack";

function ReleaseDesk() {
  const stack = useToastStack();
  const [minor, setMinor] = React.useState(2);

  const publish = () => {
    const next = minor + 1;
    setMinor(next);
    stack.toast({
      type: "success",
      title: `Release 4.${next} published`,
      description: "Live for 1,284 customers.",
      action: { label: "Undo", onClick: id => stack.dismiss(id) },
    });
  };

  const notify = (title: string, description: string) => {
    stack.toast({ type: "success", title, description });
  };

  return (
    <div className="s-msg-canvas">
      <div className="s-msg-desk">
        <h3>Northwind release desk</h3>
        <div className="s-msg-desk-actions">
          <Button variant="secondary" size="sm" onClick={publish}>
            <Rocket size={15} />
            Publish release
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => notify("Assets uploaded", "24 files · 3.1 MB")}
          >
            <Upload size={15} />
            Upload assets
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => notify("Invitation sent", "We emailed jules@northwind.co")}
          >
            <UserPlus size={15} />
            Invite teammate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => notify("Storage check complete", "2.4 GB free of 10 GB")}
          >
            <Database size={15} />
            Check storage
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => notify("Card charged", "$180.00 · Invoice #2041")}
          >
            <CreditCard size={15} />
            Charge card
          </Button>
          <Button variant="ghost" size="sm" onClick={() => stack.dismiss()}>
            <X size={15} />
            Dismiss all
          </Button>
        </div>
        <ToastStack contained label="Release notifications" />
      </div>
    </div>
  );
}

export function NorthwindRelease() {
  return (
    <ToastStackProvider>
      <ReleaseDesk />
    </ToastStackProvider>
  );
}
