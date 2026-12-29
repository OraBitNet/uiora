import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Mega Menu Morph",
  description:
    "Site header that shares one floating panel, morphing the panel and sliding content by direction when switching sections, and folding into an accordion on narrow screens.",
  descriptionZh:
    "共享一块浮层面板的站点页头，切换分区时面板形变、内容按方向滑入，窄屏折叠为手风琴面板。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Top navigation of marketing or product sites with 3 to 6 sections, each with several destinations worth explaining. Use `dropdown-menu` for a single action list; use a sidebar for in-app view switching.",
  whenToUseZh:
    "营销站或产品站的顶部导航，3 到 6 个分区、每个分区有值得说明的多个目的地。单个动作列表用 dropdown-menu；应用内视图切换用侧边栏。",
} satisfies ComponentDefinition;
