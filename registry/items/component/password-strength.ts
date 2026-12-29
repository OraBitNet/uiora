import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Password Strength",
  description:
    "New-password input with a four-segment strength meter, a rules checklist, and strength copy that changes as you type.",
  descriptionZh:
    "新建密码输入，含四段强度计、规则清单与随输入变化的强度文案。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Sign up and password changes where rules light up one by one as you type. Use `password-field` for sign in; use `progress` for progress display unrelated to passwords.",
  whenToUseZh:
    "注册与修改密码，规则需要随输入逐条点亮。登录用 password-field；与密码无关的进度展示用 progress。",
} satisfies ComponentDefinition;
