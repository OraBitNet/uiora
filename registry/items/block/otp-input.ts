import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "OTP Input",
  description:
    "A six digit verification flow with paste support, a gliding focus ring, and animated helper and error copy.",
  descriptionZh:
    "六位验证码输入：支持整段粘贴、焦点环滑动，提示与错误文案带过渡。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["use-code-slots.ts"],
  whenToUse:
    "Verification codes from email or SMS, including two-factor code entry. Use `password-field` for secrets people type from memory and `input` for any other text.",
  whenToUseZh:
    "邮件或短信验证码，以及双因素验证码输入。记住后手动输入的密码用 password-field；其他文本用 input。",
} satisfies BlockDefinition;
