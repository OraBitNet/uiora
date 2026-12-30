import { TeamSwitcher } from "../../registry/uiora/team-switcher/team-switcher";

export function WorkspacePicker() {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        minHeight: "540px",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "var(--space-6)",
      }}
    >
      <TeamSwitcher defaultOpen />
    </div>
  );
}
