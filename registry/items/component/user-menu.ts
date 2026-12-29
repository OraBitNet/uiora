import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "User Menu",
  description:
    "Account menu behind the avatar: identity, account entries, theme, and sign out, becoming a bottom sheet on narrow screens.",
  descriptionZh:
    "头像后的账户菜单：身份、账户入口、主题与退出登录，窄屏变成底部抽屉。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "The single account entry in the app header, gathering identity, account links, theme, and sign out, automatically becoming a bottom sheet on narrow screens. Use `dropdown-menu` for generic command lists; use a standalone theme toggle when only light and dark switching is needed.",
  whenToUseZh:
    "应用顶栏唯一的账户入口，集中身份、账户链接、主题与退出登录，窄屏自动变成底部抽屉。通用命令列表用 dropdown-menu；只需要深浅色切换时用独立的主题切换控件。",
} satisfies ComponentDefinition;
