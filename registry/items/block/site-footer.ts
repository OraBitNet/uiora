import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Site Footer",
  description:
    "A website footer in three layouts — link columns with a newsletter, a single quiet row, and a closing variant where an oversized brand mark rises and fades at the edge.",
  descriptionZh:
    "三种布局的网站页脚：带订阅表单的链接分栏、单行简洁版，以及超大品牌标识从底边上浮淡出的收尾版。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/badge",
    "@uiora/button",
    "@uiora/segmented-control",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "The bottom of a marketing or product site with navigation, legal and social links, a newsletter, and a system status. Use `breadcrumb` for in-page location and `card` for the surrounding content.",
  whenToUseZh:
    "营销或产品站点底部，包含导航、法务与社交链接、订阅表单与系统状态。页面位置用 breadcrumb；周边内容用 card。",
} satisfies BlockDefinition;
