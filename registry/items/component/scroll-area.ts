import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Scroll Area",
  description:
    "Native scroll container layered with thin scrollbars that fade out, with per-edge fade hints for remaining content, while keyboard and scroll snapping keep working.",
  descriptionZh:
    "原生滚动容器，叠加会淡出的细滚动条，每条边按剩余内容渐隐提示，键盘与滚动吸附照常工作。",
  dependencies: [],
  registryDependencies: [],
  whenToUse:
    "Lists, sidebars, code, or long forms that need bounded scrolling while keeping scrollbars light. Do not wrap content that fits at once; let the browser handle entire-page scrolling.",
  whenToUseZh:
    "列表、侧栏、代码或长表单等需要限高滚动、又要保持滚动条轻量的区域。内容能一次放下时不必包裹；整页滚动交给浏览器即可。",
} satisfies ComponentDefinition;
