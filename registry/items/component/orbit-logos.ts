import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Orbit Logos",
  description:
    "An integrations showcase with logos orbiting a central product mark, filterable details, and connect states.",
  descriptionZh:
    "集成展示组件，品牌标识围绕中心产品标记运行，并可筛选详情、显示连接状态。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "An integrations directory or product ecosystem showcase where selection opens connection details. Use a plain logo wall when no action follows and a data table for many comparable integrations.",
  whenToUseZh:
    "集成目录或产品生态展示，选择标识后会打开连接详情时使用。不需要后续操作的标识墙用普通展示；大量可比集成用表格。",
} satisfies ComponentDefinition;
