import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Upgrade Prompt",
  description:
    "Usage-limit upgrade card with a filling meter, rolling monthly and yearly prices, concrete unlocks, processing and error feedback, a new-limits success state, and a calm reminder that keeps the original context.",
  descriptionZh:
    "触达限制时的升级卡，包含入场填充的用量条、月付与年付滚动价格、具体权益、处理中与错误反馈、新限额成功态，以及保留原上下文的稍后提醒。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Explaining and opening an upgrade when a person reaches a plan limit or a paid feature. Use `alert` for general information; use `trial-banner` for a persistent countdown that does not interrupt the page.",
  whenToUseZh:
    "用户触及套餐限制或付费功能时解释并引导升级。普通信息用 alert；不打断页面、仅持续显示倒计时的试用提醒用 trial-banner。",
} satisfies ComponentDefinition;
