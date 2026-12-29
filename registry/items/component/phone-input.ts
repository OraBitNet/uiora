import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Phone Input",
  description:
    "Phone input with a country selector that formats as you type and outputs E.164.",
  descriptionZh:
    "电话输入：国家选择器、随输入格式化，输出 E.164。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Forms in sign up, checkout, or two-factor setup that need international numbers stored as E.164. Use the tel type of `input` when only free text is stored and numbers are never dialed; use a separate control for verification codes.",
  whenToUseZh:
    "注册、结算、双因素设置中需要国际号码并落库为 E.164 的表单。只存自由文本、从不拨号时用 input 的 tel 类型；验证码用独立控件。",
} satisfies ComponentDefinition;
