import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Password Field",
  description:
    "Password input with a show and hide toggle, where the eye icon expresses the current state through a slash.",
  descriptionZh:
    "带显示与隐藏切换的密码输入，眼睛图标通过划线表达当前状态。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Sensitive input that needs temporary reveal, such as sign in or confirm password. Use `password-strength` when creating or changing a password with strength feedback; use `input` for non-sensitive values.",
  whenToUseZh:
    "登录、确认密码等需要临时查看的敏感输入。创建或修改密码、需要强度反馈时用 password-strength；非敏感值用 input。",
} satisfies ComponentDefinition;
