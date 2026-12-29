import type { AssetDefinition } from "../../core.ts";

export const item = {
  title: "Motion tokens",
  description:
    "Shared motion presets: durations, easing, springs, stagger, and blur. The button family depends on it.",
  descriptionZh:
    "共享动效预设：时长、缓动、弹簧、交错与模糊。按钮族组件依赖它。",
  type: "registry:lib",
  files: [
    { path: "lib/motion-tokens.ts", type: "registry:lib" },
  ],
} satisfies AssetDefinition;
