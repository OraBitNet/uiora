/**
 * ExpandingButtonGroup 演示（预览专用，不进 registry files）。
 */
import { Archive, Link2, Trash2 } from "lucide-react";
import { ExpandingButtonGroup } from "../../registry/uiora/expanding-button-group/expanding-button-group";

const expandingItems = [
  {
    id: "archive",
    label: "归档",
    icon: <Archive size={15} />,
    doneLabel: "已归档",
    onSelect: async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    },
  },
  {
    id: "copy",
    label: "复制链接",
    icon: <Link2 size={15} />,
    doneLabel: "已复制",
    onSelect: () => true,
  },
  {
    id: "delete",
    label: "删除",
    icon: <Trash2 size={15} />,
    tone: "danger" as const,
  },
];

export function CompactActions() {
  return <ExpandingButtonGroup label="消息操作" items={expandingItems} />;
}
