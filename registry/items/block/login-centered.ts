import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Centered Login",
  description:
    "A passkey-first sign in and sign up card on a quiet ring backdrop that morphs through email and a six digit code.",
  descriptionZh:
    "以通行密钥为主的居中登录 / 注册卡片，环形线背景，邮箱与六位验证码步骤平滑变形。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/input", "@uiora/otp-input"],
  whenToUse:
    "A full screen sign in or sign up page where passkeys are the main method and email codes are the fallback. Use `login-split` for password sign in beside a brand photo and `login-immersive` for magic link auth over a full bleed photo.",
  whenToUseZh:
    "以通行密钥为主、邮箱验证码兜底的整页登录或注册。带品牌照片的密码登录用 login-split；整幅照片上的魔法链接登录用 login-immersive。",
} satisfies BlockDefinition;
