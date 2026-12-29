import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Image Compare",
  description:
    "Two stacked media layers with a draggable divider, horizontal or vertical orientation, spring settling, edge resistance, and a focusable slider handle for the keyboard.",
  descriptionZh:
    "两层媒体叠放，分隔条可拖拽，支持水平与垂直方向，松手后弹簧落位、到边有橡皮筋，手柄可聚焦并用键盘控制。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Comparing a before and after pair such as a raw photo and its grade, or an old and new design. Use `carousel` to browse unrelated slides.",
  whenToUseZh:
    "比较前后成对的画面，例如原片与调色、旧版与新版设计。浏览互不相关的多张内容用 carousel。",
} satisfies ComponentDefinition;
