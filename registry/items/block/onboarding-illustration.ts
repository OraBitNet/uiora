import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Onboarding Illustration",
  description:
    "A compact onboarding card whose line illustration moves through folder, files, team, and badge scenes.",
  descriptionZh:
    "紧凑的新手引导卡片，线稿插画依次经过文件夹、文件、团队与徽章场景。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A short first-run dialog in a document or workspace product with three or four steps that each need a simple picture. Use `onboarding-checklist` for tasks people complete over time.",
  whenToUseZh:
    "文档或工作台产品的首次引导弹窗，三到四个步骤各配一张简单插图。长期完成的任务清单用 onboarding-checklist。",
} satisfies BlockDefinition;
