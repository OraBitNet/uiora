/**
 * ConfirmMorph 演示（预览专用，不进 registry files）。
 */
import { ConfirmMorph } from "../../registry/uiora/confirm-morph/confirm-morph";

export function DeleteProject() {
  return (
    <ConfirmMorph
      label="删除项目"
      prompt="删除这个项目？"
      onConfirm={async () => {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }}
      onUndo={async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }}
    />
  );
}
