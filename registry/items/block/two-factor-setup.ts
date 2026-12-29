import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Two-factor Setup",
  description:
    "A three step authenticator app setup card: scan a code, confirm six digits, save backup codes, then an enabled state.",
  descriptionZh:
    "三步式验证器应用设置卡片：扫码、确认六位验证码、保存备用码，最后进入已启用状态。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["use-code-slots.ts"],
  whenToUse:
    "Turning on authenticator app two-factor from account or workspace security settings, including enforced onboarding after sign-in. Use `otp-input` for SMS or email codes only and `security-settings` for a full security page.",
  whenToUseZh:
    "在账户或工作区安全设置中开启验证器双因素，包括登录后的强制引导。仅短信或邮件验证码用 otp-input；完整安全页用 security-settings。",
} satisfies BlockDefinition;
