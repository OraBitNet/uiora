import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Kbd",
  description:
    "Shortcut key: maps modifiers to ⌘ or Ctrl by platform and can listen to global keys so keycaps sink on press and release; explicit keys can also be passed in.",
  descriptionZh:
    "快捷键：按平台把修饰键映射为 ⌘ 或 Ctrl，可监听全局按键让键帽随按下与松开沉降；也支持自行传入键位。",
  dependencies: [],
  registryDependencies: [],
  whenToUse:
    "Showing one shortcut or a set of shortcuts, such as a command palette entry or a hint beside a button. Use `shortcut-recorder` when users record their own shortcuts; purely decorative hints need no key listener and can stay static.",
  whenToUseZh:
    "展示一个或一组快捷键，例如命令面板入口或按钮旁的提示。需要用户录入自己的快捷键时用 shortcut-recorder；纯装饰性提示不必监听按键，保持静态即可。",
} satisfies ComponentDefinition;
