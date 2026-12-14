/**
 * OnboardingChecklist 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { OnboardingChecklist } from "../../registry/uiora/onboarding-checklist/onboarding-checklist";
import type { OnboardingStep } from "../../registry/uiora/onboarding-checklist/onboarding-checklist";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function NorthwindSetup() {
  const [run, setRun] = React.useState(0);
  const github = React.useRef(0);

  const steps: OnboardingStep[] = [
    {
      id: "workspace",
      title: "Create your workspace",
      description: "Northwind Studio is ready.",
    },
    {
      id: "invite",
      title: "Invite your team",
      description: "Priya and Jonas are waiting.",
      actionLabel: "Send invites",
      onAction: () => wait(850),
    },
    {
      id: "github",
      title: "Connect GitHub",
      description: "Link the northwind/web repo.",
      actionLabel: "Connect GitHub",
      onAction: async () => {
        await wait(900);
        github.current += 1;
        if (github.current === 1) throw new Error("GitHub didn’t respond.");
      },
    },
    {
      id: "security",
      title: "Turn on two-factor sign-in",
      description: "Protect admin access.",
      actionLabel: "Turn on",
      onAction: () => wait(750),
    },
  ];

  const reset = () => {
    github.current = 0;
    setRun((value) => value + 1);
  };

  return (
    <div className="s-progress-canvas">
      <div className="s-progress-onboarding-demo">
        <OnboardingChecklist
          key={run}
          title="Set up Northwind"
          doneTitle="Northwind is ready"
          defaultCompleted={["workspace"]}
          steps={steps}
        />
        <div className="s-progress-onboarding-footer">
          <button type="button" className="s-progress-onboarding-reset" onClick={reset}>
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            Reset demo
          </button>
        </div>
      </div>
    </div>
  );
}
