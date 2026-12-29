import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "FAQ Section",
  description:
    "A frequently-asked-questions section with an accordion, two-column categories, and a searchable layout that filters live.",
  descriptionZh:
    "常见问题区块：手风琴、双栏分类，以及实时筛选的可搜索布局。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/search-field",
    "@uiora/segmented-control",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "Answers to common objections near the bottom of a page or in a help center. Use `accordion` for a generic collapsible list and `contact-section` when people still need to reach a human.",
  whenToUseZh:
    "页面底部或帮助中心里针对常见疑问的回答。通用的可折叠列表用 accordion；还需要联系真人时用 contact-section。",
} satisfies BlockDefinition;
