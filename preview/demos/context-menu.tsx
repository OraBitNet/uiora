/**
 * ContextMenu 演示（预览专用，不进 registry files）。
 */
import { FileText, Link2, Trash2 } from "lucide-react";
import { ContextMenu } from "../../registry/uiora/context-menu/context-menu";

const contextItems = [
  {
    id: "copy",
    label: "复制链接",
    icon: <Link2 size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    id: "delete",
    label: "删除文件",
    icon: <Trash2 size={15} strokeWidth={1.75} />,
    destructive: true,
    onSelect: () => {},
  },
];

export function FileActions() {
  return (
    <ContextMenu label="文件操作" items={contextItems}>
      <div className="s-menu-target">
        <FileText size={18} strokeWidth={1.75} aria-hidden="true" />
        <span className="s-menu-target-text">
          <span className="s-swipe-title">季度报告.pdf</span>
          <span className="s-swipe-preview">
            右键、轻点或按 Shift+F10 打开
          </span>
        </span>
      </div>
    </ContextMenu>
  );
}
