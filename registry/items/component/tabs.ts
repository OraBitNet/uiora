import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tabs",
  description:
    "Peer view switching under the same object, with a shared sliding selection block and panels that slide by direction and morph in height.",
  descriptionZh:
    "同一对象下的对等视图切换，共享滑动选中块，面板带方向滑动与高度形变。",
  dependencies: ["@radix-ui/react-tabs", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Peer views of the same object (overview, activity, settings), and panels of differing height that need elastic transitions. Use `segmented-control` for compact value switching; use `accordion` for sectioned content read in order.",
  whenToUseZh:
    "同一对象的对等视图（概览、动态、设置），以及面板高度不一、需要弹性过渡的场景。紧凑的取值切换用 segmented-control；顺序阅读的分段内容用 accordion。",
} satisfies ComponentDefinition;
