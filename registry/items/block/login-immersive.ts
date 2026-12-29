import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Immersive Login",
  description:
    "A glass magic link card over dusk photography that folds its envelope shut once the link is sent.",
  descriptionZh:
    "覆在黄昏山景上的玻璃魔法链接卡片，发送后信封折合收起。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A magic link sign in page with a strong brand photo behind a glass card. Use `login-centered` for passkey-first auth with an email code and `login-split` for a quieter password layout.",
  whenToUseZh:
    "品牌照片上覆玻璃卡片的魔法链接登录。通行密钥加验证码用 login-centered；更安静的密码布局用 login-split。",
} satisfies BlockDefinition;
