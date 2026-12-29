import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Control Center",
  description:
    "Workspace quick settings with tiles that morph into detail, a duration dial, and rubber-banded meters.",
  descriptionZh:
    "工作区快捷设置：磁贴形变为详情、时长表盘与带橡皮筋回弹的滑杆。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A compact workspace settings surface for focus modes, sound, display size, people, and channel toggles that should stay one tap away. Use `settings-page` for a full preferences page and `segmented-control` for a single choice.",
  whenToUseZh:
    "紧凑的工作区设置面板：专注模式、声音、显示大小、成员与频道开关都应一键可达。完整偏好设置页用 settings-page；单一选择用 segmented-control。",
} satisfies ComponentDefinition;
