import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Contact Section",
  description:
    "A contact section in three layouts — a validated form that morphs into a confirmation, a list of channels with a morphing detail panel, and office cards with live local times.",
  descriptionZh:
    "三种布局的联系区块：校验后变形成确认态的表单、带变形详情面板的渠道列表，以及显示当地实时时间的办公室卡片。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/avatar",
    "@uiora/button",
    "@uiora/copy-button",
    "@uiora/input",
    "@uiora/segmented-control",
    "@uiora/textarea",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A contact or support page that collects messages, lists ways to reach the team, or shows office locations. Use `faq-section` for self-serve answers and `cta-section` to invite action.",
  whenToUseZh:
    "收集留言、列出联系渠道或展示办公地点的联系或支持页。自助解答用 faq-section；邀请行动用 cta-section。",
} satisfies BlockDefinition;
