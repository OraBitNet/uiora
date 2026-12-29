import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Logo Marquee",
  description:
    "An infinite, pause-on-hover marquee of customer logos that loops seamlessly and can play or pause on demand.",
  descriptionZh:
    "无限滚动的客户 Logo 走马灯，悬停暂停、无缝循环，并可手动播放或暂停。",
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/motion-tokens"],
  whenToUse:
    "A social-proof row of customer or partner logos on a landing page. Use `stats-band` for numbers and `cta-section` for the closing call to action.",
  whenToUseZh:
    "落地页上展示客户或合作伙伴 Logo 的信任背书行。数字用 stats-band；收尾行动号召用 cta-section。",
} satisfies BlockDefinition;
