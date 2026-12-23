/**
 * NotificationCenter 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { NotificationCenter } from "../../registry/uiora/blocks/notification-center/notification-center";
import { notificationCenterItems } from "../../registry/uiora/blocks/notification-center/notification-center.data";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        alignContent: "end",
        gap: 10,
        padding: "var(--preview-padding, 24px 24px 92px)",
        boxSizing: "border-box",
        background: "var(--surface-muted)",
      }}
    >
      <NotificationCenter notifications={[...notificationCenterItems]} />
      <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
        Open notifications
      </span>
    </div>
  );
}
