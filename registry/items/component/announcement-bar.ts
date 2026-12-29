import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Announcement Bar",
  description:
    "Slim announcement bar at the top of the site with rotating messages, a pause ring, action links, and a live countdown, folding on dismiss and remembered locally.",
  descriptionZh:
    "站点顶部的细条公告：多条消息轮播、暂停环、行动链接与实时倒计时，关闭时折叠并可在本地记住。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Site-level promotions, releases, or maintenance notices placed above the header. Use `alert` for notices tied to a block or form; use `toast` to report a just-completed action; use `cookie-consent` when consent is needed.",
  whenToUseZh:
    "站点级促销、发布或维护通知，置于页头之上。只与某个区块或表单相关的提示用 alert；汇报刚刚完成的动作用 toast；需要征求同意时用 cookie-consent。",
} satisfies ComponentDefinition;
