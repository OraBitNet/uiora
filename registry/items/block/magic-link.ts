import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Magic Link",
  description:
    "A passwordless sign in card with inline email validation, a sealing envelope, inbox shortcuts, and a resend countdown.",
  descriptionZh:
    "免密登录卡片：邮箱内联校验、信封折合动画、收件箱快捷入口与重发倒计时。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Passwordless sign in or sign up by email link with optional Google and GitHub sign in, or B2B work email gates. Use `login-centered` for one time codes typed into the app and `login-split` for full page imagery layouts.",
  whenToUseZh:
    "邮件链接免密登录或注册，可选 Google 与 GitHub 登录，也适合 B2B 工作邮箱门槛。应用内输入验证码用 login-centered；整页图片布局用 login-split。",
} satisfies BlockDefinition;
