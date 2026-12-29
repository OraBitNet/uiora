import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Status Dot",
  description:
    "A small status mark for online, busy, away, degraded or offline; each state has its own shape, a calm pulse while live, and a label that morphs without a width jump.",
  descriptionZh:
    "小型状态标记，覆盖在线、忙碌、离开、降级与离线；每种状态各有形状，在线时带平静脉冲，标签切换时宽度不跳动。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Presence next to a person's name or avatar, or service and device health in a list or header. Use `badge` for a labelled status pill with a background; use `alert` when the status needs explanation or an action.",
  whenToUseZh:
    "用在人名或头像旁表示在线状态，或在列表、页头里表示服务与设备健康。需要带背景的标签式状态用 badge；状态需要说明或操作时用 alert。",
} satisfies ComponentDefinition;
