import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Switch",
  description:
    "Setting that takes effect immediately, with the thumb stretching while pressed and springing into place on release.",
  descriptionZh:
    "立即生效的开关，滑块按下时拉伸，松手后弹簧落位。",
  status: "stable",
  dependencies: ["@radix-ui/react-switch", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "On and off settings that take effect immediately, such as notifications or public visibility. Use `checkbox` for multi-select applied on submit; use `radio-group` for a few mutually exclusive options.",
  whenToUseZh:
    "设置项里立即生效的开与关，例如通知与公开范围。表单中随提交一起生效的多选用 checkbox；少量互斥选项用 radio-group。",
} satisfies ComponentDefinition;
