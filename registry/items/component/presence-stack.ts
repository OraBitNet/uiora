import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Presence Stack",
  description:
    "Presence stack: shows who is here in real time, with elastic transitions as avatars join and leave, a name label sliding out on hover, and a full roster on click marked online, away, or typing.",
  descriptionZh:
    "在场堆叠：实时展示当前在这里的人，头像加入与离开时有弹性过渡，悬停滑出一条姓名标签，点击展开完整名单并标注在线、空闲与正在输入。",
  dependencies: ["motion", "@radix-ui/react-popover"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Collaborative surfaces that show who is here right now as the count and statuses change. Use `avatar-group` for a static member list; use `avatar` for a single identity; pass onPersonSelect when someone must be picked, treating the popover as a lightweight presence menu.",
  whenToUseZh:
    "协作界面里展示「谁现在在这里」，人数会增减、状态会变化。静态成员名单用 avatar-group；只需要一个身份时用 avatar；需要从中选择某人时接上 onPersonSelect，把弹层当作轻量的在场菜单。",
} satisfies ComponentDefinition;
