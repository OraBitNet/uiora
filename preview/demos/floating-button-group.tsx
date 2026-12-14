/**
 * FloatingButtonGroup 演示（预览专用，不进 registry files）。
 */
import { Play, Redo2, Share2, Undo2 } from "lucide-react";
import { FloatingButtonGroup } from "../../registry/uiora/floating-button-group/floating-button-group";

const floatingItems = [
  { id: "undo", label: "撤销", icon: <Undo2 size={16} />, iconOnly: true },
  { id: "redo", label: "重做", icon: <Redo2 size={16} />, iconOnly: true },
  { type: "separator" as const, id: "cluster" },
  { id: "share", label: "分享", icon: <Share2 size={16} />, iconOnly: true },
  {
    id: "present",
    label: "演示",
    icon: <Play size={16} />,
    iconOnly: true,
    pressed: true,
  },
];

export function FloatingToolbar() {
  return (
    <FloatingButtonGroup
      label="画布操作"
      items={floatingItems}
      variant="floating"
    />
  );
}
