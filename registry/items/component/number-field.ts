import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Number Field",
  description:
    "Numeric input with bounds, step buttons, rolling digits, and a scrub-to-adjust label.",
  descriptionZh:
    "有上下界的数字输入，带步进按钮、滚动数字与拖动标签微调。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Numbers with bounds that need precise values, such as seats or quantity. Use a slider when only an approximate position matters; use `input` for digit strings such as phone numbers or postal codes.",
  whenToUseZh:
    "座位数、数量等有上下界、需要精确取值的数字。只要大致位置时用滑块；电话、邮编这类数字串用 input。",
} satisfies ComponentDefinition;
