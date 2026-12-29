import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Sign In",
  description:
    "A sign in card that moves from email to a six digit code to a signed in account, with passkey and single sign-on buttons.",
  descriptionZh:
    "从邮箱到六位验证码再到完成身份认证的登录卡片，附带通行密钥与单点登录按钮。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/avatar",
    "@uiora/button",
    "@uiora/input",
    "@uiora/otp-input",
  ],
  whenToUse:
    "The entry screen of an app with passwordless email code sign in, passkeys, and single sign-on. Use `login-centered`, `login-split`, or `login-immersive` for full page password layouts; use `signup-form` to create an account.",
  whenToUseZh:
    "免密邮箱验证码登录的应用入口页，同时支持通行密钥与单点登录。整页密码登录用 login-centered、login-split 或 login-immersive；注册用 signup-form。",
} satisfies BlockDefinition;
