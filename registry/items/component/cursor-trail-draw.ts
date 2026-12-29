import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Cursor Trail Draw",
  description:
    "Whiteboard where pressure-shaped ink snaps to clean shapes, a laser trail fades, and full keyboard drawing works.",
  descriptionZh:
    "白板：随压力成形的墨迹吸附为干净图形，激光笔留下渐隐轨迹，并支持完整键盘绘图。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A design review, planning, or teaching tool where people sketch boxes, flows, and circles quickly and want them tidy, or a landing page that lets visitors try sketching. Use `signature-pad` for signatures and a full canvas editor when selection, text, layers, or zoom are needed.",
  whenToUseZh:
    "设计评审、规划或教学工具中，人们快速画方框、流程与圆圈并希望它们整洁，或让访客直接试用绘图的落地页。签名用 signature-pad；需要选择、文本、图层或缩放时用完整画布编辑器。",
} satisfies ComponentDefinition;
