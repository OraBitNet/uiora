import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Action Button",
  description:
    "Action button with a trailing arrow that runs async work and shows pending and success inside the button.",
  descriptionZh:
    "带尾部箭头的行动按钮，异步执行并在按钮内显示 pending 与成功。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Actions such as save, publish, or submit that show their result in place. Use `button` for plain loading; use `action-swap` when the state persists long-term.",
  whenToUseZh:
    "保存、发布、提交等需要就地显示结果的动作。只是普通 loading 用 button；状态会长期保留时用 action-swap。",
} satisfies ComponentDefinition;
