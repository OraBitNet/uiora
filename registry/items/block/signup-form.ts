import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Signup Form",
  description:
    "An account creation card with single sign-on, field validation, password strength, product updates, and a completion state.",
  descriptionZh:
    "账号注册卡片：单点登录、字段校验、密码强度、产品更新订阅与完成状态。",
  dependencies: ["motion"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/checkbox",
    "@uiora/input",
    "@uiora/password-field",
  ],
  whenToUse:
    "The client side of an email and password sign-up with optional social providers and a product updates opt-in. Use `sign-in` or `login-split` for returning users and `otp-input` for passwordless sign-up.",
  whenToUseZh:
    "邮箱密码注册的客户端表单，可选社交登录与产品更新订阅。老用户登录用 sign-in 或 login-split；免密注册用 otp-input。",
} satisfies BlockDefinition;
