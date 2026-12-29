import { useState } from "react";
import { Building2, Globe, LockKeyhole, Mail } from "lucide-react";
import { ShareSheet } from "../../registry/uiora/share-sheet/share-sheet";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./share-sheet.demo.css";

const people = ["Emma Collins", "Marcus Johnson", "Jasmine Brooks", "Daniel Kim", "Chloe Nguyen"].map(
  (name) => ({
    id: name,
    name,
    avatar: `/media/people/${name.toLowerCase().replace(" ", "-")}.webp`,
  }),
);
const access = [
  {
    value: "private",
    label: "Only people invited",
    description: "Nobody else can open it",
    icon: <LockKeyhole />,
  },
  { value: "team", label: "Anyone at Northwind", description: "Can view and comment", icon: <Building2 /> },
  { value: "public", label: "Anyone with the link", description: "Can view", icon: <Globe /> },
];
const channels = [
  { id: "email", label: "Email", icon: <Mail color="var(--link-accent)" />, doneLabel: "Sent" },
  {
    id: "slack",
    label: "Slack",
    icon: <img alt="" src="/media/integrations/slack.svg" />,
    doneLabel: "Posted",
  },
  { id: "x", label: "X", icon: <span aria-hidden="true">𝕏</span>, doneLabel: "Posted" },
];
export function LaunchPlan() {
  const [result, setResult] = useState("Success");
  async function simulate() {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (result === "Failure") throw new Error("Couldn’t send. Try again.");
  }
  return (
    <div className="launch-plan">
      <div>
        <ShareSheet
          title="Q3 launch plan"
          link="https://nw.example/q3"
          align="center"
          people={people}
          access={access}
          defaultAccess="team"
          channels={channels}
          onSend={simulate}
          onChannel={simulate}
        />
      </div>
      <footer>
        Simulate
        <SegmentedControl
          label="Simulate"
          options={["Success", "Failure"].map((value) => ({ value, label: value }))}
          value={result}
          onValueChange={setResult}
        />
      </footer>
    </div>
  );
}
