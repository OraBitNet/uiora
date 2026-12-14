/**
 * ActionButton 演示（预览专用，不随 registry 安装）。
 */
import { ActionButton } from "../../registry/uiora/action-button/action-button";

export function AsyncAction() {
  return (
    <ActionButton
      label="发布版本"
      pendingLabel="发布中"
      successLabel="已发布"
      onAction={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    />
  );
}
