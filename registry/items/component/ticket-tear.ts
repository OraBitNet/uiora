import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Ticket Tear",
  description:
    "Event ticket with a perforated stub that tears along its holes when pulled and drops away, with controlled or uncontrolled state and keyboard support.",
  descriptionZh:
    "带可拖拽齿孔票根的活动门票，下拉时会沿孔位逐段撕开并掉落，支持受控/非受控状态与键盘操作。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Doors, workshops, cinemas, and one-time access passes where checking in should feel physical. Use `button` with a confirmation state for ordinary one-way actions without the ticket metaphor.",
  whenToUseZh:
    "检票口、工作坊、影院和一次性通行证，希望签到具有实体撕票感。普通单向动作使用带确认状态的 button，不需要门票隐喻。",
} satisfies ComponentDefinition;
