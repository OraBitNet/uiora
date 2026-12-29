import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Progress",
  description:
    "Labeled linear progress bar with a count: the fill advances on a spring, turns green and draws a check on completion, and the count width is reserved to avoid jumping.",
  descriptionZh:
    "带标签与计数的线性进度条：填充在弹簧上推进，完成时变绿并画出勾，计数宽度预留以免跳动。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Task progress with a known total that must show the used percentage, such as upload, import, or install. Use `skeleton` for waits of unknown duration; use `stepper` for step-by-step flows; use `usage-meter` for quota usage.",
  whenToUseZh:
    "上传、导入、安装这类有明确总量、需要展示已用百分比的任务进度。未知总时长的等待用 skeleton；分步流程用 stepper；配额占用用 usage-meter。",
} satisfies ComponentDefinition;
