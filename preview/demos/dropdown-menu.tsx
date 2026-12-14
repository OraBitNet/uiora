/**
 * DropdownMenu 演示（预览专用，不进 registry files）。
 */
import { Copy, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "../../registry/uiora/dropdown-menu/dropdown-menu";

const dropdownActions = [
  {
    label: "重命名",
    icon: <Pencil size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "复制",
    icon: <Copy size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "删除",
    icon: <Trash2 size={15} strokeWidth={1.75} />,
    destructive: true,
    separatorBefore: true,
    onSelect: () => {},
  },
];

export function Actions() {
  return <DropdownMenu label="操作" items={dropdownActions} />;
}
