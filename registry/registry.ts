/**
 * uiora registry
 * ---------------------------------------------------------------------------
 * A single source of truth for what ships to users. The `/r/[name]` route
 * serves these definitions as shadcn registry items, so `npx shadcn add`
 * copies the same files the docs site renders.
 */

export type RegistryFileType = "registry:ui" | "registry:file" | "registry:lib";

export interface RegistryFile {
  /** Path inside this repository. */
  path: string;
  /** Path the file lands on in the user's project. */
  target: string;
  type: RegistryFileType;
}

export interface RegistryItem {
  name: string;
  title: string;
  description: string;
  type: "registry:ui" | "registry:file" | "registry:lib";
  category: "基础" | "表单" | "数据展示" | "浮层";
  /** npm packages the installed source imports. */
  dependencies?: string[];
  /** Other registry items this one needs. */
  registryDependencies?: string[];
  files: RegistryFile[];
  /** Shown on the component page. */
  whenToUse?: string;
}

const ui = (name: string): RegistryFile[] => [
  {
    path: `registry/uiora/${name}/${name}.tsx`,
    target: `components/uiora/${name}/${name}.tsx`,
    type: "registry:ui",
  },
  {
    path: `registry/uiora/${name}/${name}.module.css`,
    target: `components/uiora/${name}/${name}.module.css`,
    type: "registry:file",
  },
];

export const registry: RegistryItem[] = [
  {
    name: "foundation",
    title: "Foundation",
    description:
      "全部设计 token：颜色、字体、间距、圆角、阴影、动效与焦点环。每个项目只导入一次。",
    type: "registry:file",
    category: "基础",
    files: [
      {
        path: "registry/uiora/foundation.css",
        target: "components/uiora/foundation.css",
        type: "registry:file",
      },
    ],
  },
  {
    name: "cx",
    title: "cx",
    description: "拼接条件 className 的小工具，零依赖。",
    type: "registry:lib",
    category: "基础",
    files: [
      {
        path: "registry/uiora/lib/cx.ts",
        target: "components/uiora/lib/cx.ts",
        type: "registry:lib",
      },
    ],
  },
  {
    name: "button",
    title: "Button",
    description: "触发一个动作。一个界面只保留一个 primary。",
    type: "registry:ui",
    category: "基础",
    dependencies: ["@radix-ui/react-slot", "lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("button"),
    whenToUse:
      "提交、确认、创建。破坏性动作用 danger，次级动作从 secondary 或 ghost 里选，不要出现两个 primary。",
  },
  {
    name: "input",
    title: "Input",
    description: "单行文本输入，可带前置图标与后缀插槽。",
    type: "registry:ui",
    category: "表单",
    registryDependencies: ["@uiora/cx"],
    files: ui("input"),
    whenToUse:
      "输入长度在一行内。多行用 textarea，选项固定且少于 5 个用 radio-group。",
  },
  {
    name: "switch",
    title: "Switch",
    description: "立即生效的开关，带可点击的标签与说明。",
    type: "registry:ui",
    category: "表单",
    dependencies: ["@radix-ui/react-switch"],
    registryDependencies: ["@uiora/cx"],
    files: ui("switch"),
    whenToUse:
      "切换后立刻生效的设置项。需要随表单一起提交时用 checkbox。",
  },
  {
    name: "badge",
    title: "Badge",
    description: "状态与强调标记。颜色只在有含义时出现。",
    type: "registry:ui",
    category: "数据展示",
    registryDependencies: ["@uiora/cx"],
    files: ui("badge"),
    whenToUse:
      "accent 表示强调（New、推荐），success / warning / danger 只表示状态。不要用它装饰标题。",
  },
  {
    name: "card",
    title: "Card",
    description: "一个有真实边界的容器，包含标题、描述、内容与页脚。",
    type: "registry:ui",
    category: "数据展示",
    registryDependencies: ["@uiora/cx"],
    files: ui("card"),
    whenToUse:
      "内容确实需要与页面其余部分分开时。能用间距和一条分割线解决，就不要套卡片，也不要在卡片里再套卡片。",
  },
  {
    name: "tabs",
    title: "Tabs",
    description: "同一对象的并列面板，键盘方向键可切换。",
    type: "registry:ui",
    category: "数据展示",
    dependencies: ["@radix-ui/react-tabs"],
    registryDependencies: ["@uiora/cx"],
    files: ui("tabs"),
    whenToUse:
      "同一份数据的几个并列视图。只是切换筛选条件时，用 segmented-control 而不是 tabs。",
  },
  {
    name: "select",
    title: "Select",
    description: "从较长列表里选一项，支持分组、禁用与键盘输入定位。",
    type: "registry:ui",
    category: "表单",
    dependencies: ["@radix-ui/react-select", "lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("select"),
    whenToUse:
      "选项超过 5 个。少于 5 个且需要一眼看全时，用 radio-group。",
  },
  {
    name: "dialog",
    title: "Dialog",
    description: "必须打断当前流程的决策浮层，焦点被限制在内部。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("dialog"),
    whenToUse:
      "需要用户确认或填写一小段信息的临界决策。长表单或需要对照页面内容的详情，用 drawer。",
  },
];

export function getRegistryItem(name: string): RegistryItem | undefined {
  return registry.find((item) => item.name === name);
}

export const componentItems = registry.filter(
  (item) => item.type === "registry:ui",
);
