import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Login Split",
  description:
    "A split sign in screen: an email-first form that morphs into a password step beside a brand photo.",
  descriptionZh:
    "左右分栏的登录页：先输入邮箱，再平滑进入密码步骤，另一侧为品牌照片。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Password-based sign in with an email-first step beside a brand photo. Use `login-centered` for passkey-first auth, `login-immersive` for magic links, and `signup-form` for account creation.",
  whenToUseZh:
    "带品牌照片的邮箱优先密码登录。通行密钥优先用 login-centered；魔法链接用 login-immersive；注册用 signup-form。",
} satisfies BlockDefinition;
