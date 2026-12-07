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
  category: "基础" | "按钮" | "手势" | "表单" | "数据展示" | "浮层";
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
    name: "motion-tokens",
    title: "Motion tokens",
    description:
      "共享动效预设：时长、缓动、弹簧、交错与模糊。按钮族组件依赖它。",
    type: "registry:lib",
    category: "基础",
    files: [
      {
        path: "registry/uiora/lib/motion-tokens.ts",
        target: "components/uiora/lib/motion-tokens.ts",
        type: "registry:lib",
      },
    ],
  },
  {
    name: "button",
    title: "Button",
    description:
      "触发一个动作，带按压反馈与标签宽度形变。一个界面只保留一个 primary。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "@radix-ui/react-slot"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("button"),
    whenToUse:
      "提交、确认、创建等单一动作。primary 使用前景色填充，破坏性动作用描边的 danger；只需要在按钮内显示异步结果时用 action-button。",
  },
  {
    name: "action-button",
    title: "Action Button",
    description:
      "带尾部箭头的行动按钮，异步执行并在按钮内显示 pending 与成功。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("action-button"),
    whenToUse:
      "保存、发布、提交等需要就地显示结果的动作。只是普通 loading 用 button；状态会长期保留时用 action-swap。",
  },
  {
    name: "split-button",
    title: "Split Button",
    description: "主操作与一个下拉菜单合并，提供少量相近动作。",
    type: "registry:ui",
    category: "按钮",
    dependencies: [
      "motion",
      "lucide-react",
      "@radix-ui/react-dropdown-menu",
    ],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("split-button"),
    whenToUse:
      "一个默认动作加两到五个变体，例如合并方式或导出格式。没有默认动作时用 button-group 或下拉菜单。",
  },
  {
    name: "button-group",
    title: "Button Group",
    description:
      "相关动作合并在一个表面内，带共享高亮、分隔线与可选菜单。",
    type: "registry:ui",
    category: "按钮",
    dependencies: [
      "motion",
      "lucide-react",
      "@radix-ui/react-dropdown-menu",
    ],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("button-group"),
    whenToUse:
      "同一对象的少量相关动作，例如回复、全部回复与转发。选项需要保持选中时用 toggle-group；只有一个主操作时用 split-button。",
  },
  {
    name: "floating-button-group",
    title: "Floating Button Group",
    description:
      "轻量浮动工具条，一个共享高亮在按钮之间移动，按压后稳定落位。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "@radix-ui/react-tooltip"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      ...ui("floating-button-group"),
      {
        path: "registry/uiora/tooltip/tooltip.tsx",
        target: "components/uiora/tooltip/tooltip.tsx",
        type: "registry:ui",
      },
      {
        path: "registry/uiora/tooltip/tooltip.module.css",
        target: "components/uiora/tooltip/tooltip.module.css",
        type: "registry:file",
      },
    ],
    whenToUse:
      "编辑器、画布或选区工具条。选项需要保持选中时用 toggle-group；动作过多时改用下拉菜单。",
  },
  {
    name: "expanding-button-group",
    title: "Expanding Button Group",
    description:
      "紧凑图标组，悬停或聚焦时展开标签，动作完成后在按钮内确认。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expanding-button-group"),
    whenToUse:
      "空间紧张但标签需要一眼可见的消息、文件或卡片操作条。只有一两个动作时用普通按钮；超过约六个动作时用菜单。",
  },
  {
    name: "copy-button",
    title: "Copy Button",
    description:
      "复制文本并在原位显示 Copied 或失败，图标与文字一起给出反馈。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      ...ui("copy-button"),
      {
        path: "registry/uiora/lib/use-copy-feedback.ts",
        target: "components/uiora/lib/use-copy-feedback.ts",
        type: "registry:lib",
      },
    ],
    whenToUse:
      "API key、安装命令、链接或代码片段旁。复制有多个变体时用 split-button；完整代码块用 code-block。",
  },
  {
    name: "confirm-morph",
    title: "Confirm Morph",
    description:
      "破坏性按钮在原位变成确认问题、spinner 与带 Undo 的结果。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("confirm-morph"),
    whenToUse:
      "删除、撤销访问或丢弃草稿等需要就地确认的动作。后果需要多行说明时用 dialog；误触几乎不可能时用 hold-to-confirm。",
  },
  {
    name: "hold-to-confirm",
    title: "Hold to Confirm",
    description: "按住才提交，填充跟随按住进度，提前松开则回退。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("hold-to-confirm"),
    whenToUse:
      "删除、撤销等破坏性动作，且后果已经在屏幕上可见。需要先阅读说明时用 dialog；安全且可撤销的动作用 button。",
  },
  {
    name: "action-swap",
    title: "Action Swap",
    description:
      "在多个状态间循环的胶囊按钮，异步工作时显示 pending 与失败。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("action-swap"),
    whenToUse:
      "关注与已关注、发送与已发送等会长期切换的状态。单次保存结果用 action-button；标签不变时用 button。",
  },
  {
    name: "icon-morph",
    title: "Icon Morph",
    description: "八个双状态图标，用形变代替直接切换。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("icon-morph"),
    whenToUse:
      "菜单与关闭、播放与暂停、复制与勾选等图标切换。完整复制控件用 copy-button；带文字的主题切换用 theme-switch。",
  },
  {
    name: "swipe-actions",
    title: "Swipe Actions",
    description: "列表行横向滑动露出操作，同时提供同名的更多操作菜单。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("swipe-actions"),
    whenToUse:
      "触屏优先的三件式列表：收件箱、通知、任务，每行一到两个快速操作。桌面表格用行内菜单；单条破坏性操作且不在列表里时用 hold-to-confirm。",
  },
  {
    name: "reactions",
    title: "Reactions",
    description: "带计数的回应条，点按即切换，加号打开回应面板。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["@radix-ui/react-popover", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("reactions"),
    whenToUse:
      "评论、动态或发布说明上的轻量表态，需要计数与多人叠加。只想表达单一长期状态时用 action-swap；只展示计数用 badge。",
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
