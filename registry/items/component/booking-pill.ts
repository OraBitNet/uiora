import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Booking Pill",
  description:
    "One pill that reshapes through party size, date, time, and a booking ticket.",
  descriptionZh:
    "一个胶囊控件依次形变为人数、日期、时间与预订票据。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Venue or service pages where booking a table or slot is the one action people came for, especially mobile-first flows that walk through party size, date, time, and confirm in one surface. Use `date-reel` when the date is the only decision and a full calendar needs to show availability.",
  whenToUseZh:
    "场馆或服务页面中，预订桌位或时段是用户此行的主要动作，尤其是移动优先的单面流程：人数、日期、时间与确认都在同一个控件内完成。只需要选日期并查看整月可用性时用 date-reel。",
} satisfies ComponentDefinition;
