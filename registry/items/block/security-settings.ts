import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Security Settings",
  description:
    "A security page with password changes, two-factor authentication, passkeys, active sessions, and account recovery in one reviewable stack.",
  descriptionZh:
    "安全设置页：修改密码、双因素验证、通行密钥、活跃会话与账户恢复集中在一组可审阅的卡片中。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/badge",
    "@uiora/button",
    "@uiora/checkbox",
    "@uiora/copy-button",
    "@uiora/hold-to-confirm",
    "@uiora/password-field",
    "@uiora/password-strength",
    "@uiora/otp-input",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A dedicated security page for password, two-factor, passkeys, sessions, and recovery. Use `two-factor-setup` for only the authenticator flow; use `settings-page` when security is one pane among several.",
  whenToUseZh:
    "包含密码、双因素、通行密钥、会话与恢复的独立安全页。仅验证器流程用 two-factor-setup；安全只是多个分区之一时用 settings-page。",
} satisfies BlockDefinition;
