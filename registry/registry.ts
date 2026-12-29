/**
 * uiora registry
 * ---------------------------------------------------------------------------
 * A single source of truth for what ships to users. The `/r/[name]` route
 * serves these definitions as shadcn registry items, so `npx shadcn add`
 * copies the same files the docs site renders.
 */

export type RegistryFileType = "registry:ui" | "registry:file" | "registry:lib";

/** 交付形态，与 category（主题分类）正交。 */
export type RegistryKind = "component" | "ai" | "block" | "screen";

/** 成熟度：stable 必须有可自动验证的 a11y 与键盘测试，beta / experimental 按覆盖程度递降。 */
export type RegistryStatus = "stable" | "beta" | "experimental";

/** 条目的接入契约；block / screen 必须提供。 */
export interface RegistryContract {
  schemaVersion: 1;
  callbacks: Array<{
    name: string;
    signature: string;
    required?: boolean;
    description: string;
  }>;
  state: {
    owner: "component" | "consumer" | "shared";
    description: string;
    controlledProps?: string[];
  };
  failure: {
    default: string;
    retry?: string;
    notes?: string;
  };
  data: {
    demoFiles: string[];
    mustReplace: boolean;
    notes?: string;
  };
}

/** 依赖只能从低层级引用高层级，数值越大越复合。 */
export const KIND_LEVEL: Record<RegistryKind, number> = {
  component: 0,
  ai: 1,
  block: 2,
  screen: 3,
};

/** 目录与 URL 的保留名，任何条目都不能占用。 */
export const RESERVED_NAMES = new Set([
  "registry",
  "lib",
  "ai",
  "blocks",
  "screens",
]);

export interface RegistryFile {
  /** Path inside this repository. */
  path: string;
  /** Path the file lands on in the user's project. */
  target: string;
  type: RegistryFileType;
}

export type PreviewStrategy = "inline" | "isolated" | "screen";

export interface PreviewConfig {
  strategy?: PreviewStrategy;
}

export interface RegistryItem {
  preview?: PreviewConfig;
  name: string;
  title: string;
  description: string;
  /** Chinese copy used by the docs site. */
  descriptionZh?: string;
  type: "registry:ui" | "registry:block" | "registry:file" | "registry:lib";
  /** 交付形态，缺省为 component。 */
  kind?: RegistryKind;
  /** 成熟度，缺省为 beta。 */
  status?: RegistryStatus;
  /** 接入契约 JSON 的仓库相对路径；block / screen 必须提供。 */
  contract?: string;
  /** block / screen 的示例数据文件，保证安装后不是空白。 */
  sampleData?: string[];
  category:
    | "基础"
    | "选择"
    | "选择器"
    | "开关"
    | "按钮"
    | "手势"
    | "菜单"
    | "文本输入"
    | "滑块"
    | "编辑"
    | "导航"
    | "应用外壳"
    | "展开"
    | "卡片"
    | "浮层"
    | "消息"
    | "进度"
    | "图表"
    | "头像"
    | "表格"
    | "活动"
    | "媒体"
    | "文本效果"
    | "认证"
    | "设置";
  /** npm packages the installed source imports. */
  dependencies?: string[];
  /** Other registry items this one needs. */
  registryDependencies?: string[];
  files: RegistryFile[];
  /** Shown on the component page. */
  whenToUse?: string;
  /** Chinese copy used by the docs site. */
  whenToUseZh?: string;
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

/** 区块固定携带源码、样式与示例数据，安装后即可直接渲染。 */
const block = (name: string): RegistryFile[] => [
  {
    path: `registry/uiora/blocks/${name}/${name}.tsx`,
    target: `components/uiora/blocks/${name}/${name}.tsx`,
    type: "registry:ui",
  },
  {
    path: `registry/uiora/blocks/${name}/${name}.module.css`,
    target: `components/uiora/blocks/${name}/${name}.module.css`,
    type: "registry:file",
  },
  {
    path: `registry/uiora/blocks/${name}/${name}.data.ts`,
    target: `components/uiora/blocks/${name}/${name}.data.ts`,
    type: "registry:file",
  },
];

const screen = (name: string, files: string[]): RegistryFile[] => [
  {
    path: `registry/uiora/screen/${name}/${name}.tsx`,
    target: `components/uiora/screen/${name}/${name}.tsx`,
    type: "registry:ui",
  },
  {
    path: `registry/uiora/screen/${name}/${name}.module.css`,
    target: `components/uiora/screen/${name}/${name}.module.css`,
    type: "registry:file",
  },
  ...files.map((file) => ({
    path: `registry/uiora/screen/${name}/${file}`,
    target: `components/uiora/screen/${name}/${file}`,
    type: "registry:file" as const,
  })),
];

export const registry: RegistryItem[] = [
  {
    name: "crm-contacts",
    title: "CRM Contacts",
    description:
      "An Arc-style CRM workspace with a dense people grid, saved views, companies, a deal pipeline, follow-up tasks, and an inline record panel.",
    descriptionZh:
      "Arc 风格的完整 CRM 工作区：高密度联系人表格、保存视图、公司、交易管线、跟进任务与内嵌记录面板。",
    type: "registry:ui",
    kind: "screen",
    preview: { strategy: "screen" },
    status: "beta",
    contract: "contracts/crm-contacts.contract.json",
    category: "应用外壳",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/button", "@uiora/avatar", "@uiora/copy-button"],
    files: screen("crm-contacts", [
      "crm-shell.tsx",
      "crm-people-page.tsx",
      "crm-companies-page.tsx",
      "crm-deals-page.tsx",
      "crm-tasks-page.tsx",
      "crm-record-panel.tsx",
      "crm-context.tsx",
      "crm-primitives.tsx",
      "crm.data.ts",
    ]),
    sampleData: ["registry/uiora/screen/crm-contacts/crm.data.ts"],
    whenToUse:
      "A contact-first CRM workspace where a team manages people, companies, pipeline, follow-up tasks and relationship history without leaving one screen. Use `data-table` for a standalone sortable table and `sidebar` when only navigation is needed.",
    whenToUseZh:
      "以联系人为中心、团队需要在一个屏幕内管理人员、公司、销售管线、跟进任务与关系历史的 CRM 工作区。独立可排序表格用 data-table；只需要导航时用 sidebar。",
  },
  {
    name: "foundation",
    title: "Foundation",
    description:
      "All design tokens: color, type, spacing, radius, shadow, motion, and focus ring. Import once per project.",
    descriptionZh:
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
    description: "Tiny zero-dependency utility for composing conditional classNames.",
    descriptionZh: "拼接条件 className 的小工具，零依赖。",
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
      "Shared motion presets: durations, easing, springs, stagger, and blur. The button family depends on it.",
    descriptionZh:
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
      "Triggers an action, with press feedback and label width morph. Keep one primary per view.",
    descriptionZh:
      "触发一个动作，带按压反馈与标签宽度形变。一个界面只保留一个 primary。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "@radix-ui/react-slot"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("button"),
    whenToUse:
      "Single actions such as submit, confirm, or create. primary fills with the foreground color and destructive actions use an outlined danger; use `action-button` when you only need to show an async result inside the button.",
    whenToUseZh:
      "提交、确认、创建等单一动作。primary 使用前景色填充，破坏性动作用描边的 danger；只需要在按钮内显示异步结果时用 action-button。",
  },
  {
    name: "action-button",
    title: "Action Button",
    description:
      "Action button with a trailing arrow that runs async work and shows pending and success inside the button.",
    descriptionZh:
      "带尾部箭头的行动按钮，异步执行并在按钮内显示 pending 与成功。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("action-button"),
    whenToUse:
      "Actions such as save, publish, or submit that show their result in place. Use `button` for plain loading; use `action-swap` when the state persists long-term.",
    whenToUseZh:
      "保存、发布、提交等需要就地显示结果的动作。只是普通 loading 用 button；状态会长期保留时用 action-swap。",
  },
  {
    name: "split-button",
    title: "Split Button",
    description:
      "Combines a primary action with a dropdown menu of a few related actions.",
    descriptionZh: "主操作与一个下拉菜单合并，提供少量相近动作。",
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
      "One default action plus two to five variants, such as merge strategy or export format. Use `button-group` or a dropdown menu when there is no default action.",
    whenToUseZh:
      "一个默认动作加两到五个变体，例如合并方式或导出格式。没有默认动作时用 button-group 或下拉菜单。",
  },
  {
    name: "button-group",
    title: "Button Group",
    description:
      "Related actions merged into a single surface, with shared highlight, separators, and an optional menu.",
    descriptionZh:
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
      "A few related actions on the same object, such as reply, reply all, and forward. Use `toggle-group` when options need to stay selected; use `split-button` when there is one primary action.",
    whenToUseZh:
      "同一对象的少量相关动作，例如回复、全部回复与转发。选项需要保持选中时用 toggle-group；只有一个主操作时用 split-button。",
  },
  {
    name: "floating-button-group",
    title: "Floating Button Group",
    description:
      "Lightweight floating toolbar where a shared highlight moves between buttons and settles after a press.",
    descriptionZh:
      "轻量浮动工具条，一个共享高亮在按钮之间移动，按压后稳定落位。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "@radix-ui/react-tooltip"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/tooltip"],
    files: ui("floating-button-group"),
    whenToUse:
      "Editor, canvas, or selection toolbars. Use `toggle-group` when options need to stay selected; use a dropdown menu when there are too many actions.",
    whenToUseZh:
      "编辑器、画布或选区工具条。选项需要保持选中时用 toggle-group；动作过多时改用下拉菜单。",
  },
  {
    name: "expanding-button-group",
    title: "Expanding Button Group",
    description:
      "Compact icon group that reveals labels on hover or focus and confirms inside the button after an action completes.",
    descriptionZh:
      "紧凑图标组，悬停或聚焦时展开标签，动作完成后在按钮内确认。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expanding-button-group"),
    whenToUse:
      "Message, file, or card action bars with tight space where labels still need to be visible at a glance. Use plain buttons for one or two actions; use a menu beyond about six actions.",
    whenToUseZh:
      "空间紧张但标签需要一眼可见的消息、文件或卡片操作条。只有一两个动作时用普通按钮；超过约六个动作时用菜单。",
  },
  {
    name: "copy-button",
    title: "Copy Button",
    description:
      "Copies text and shows Copied or a failure in place, with icon and text feedback together.",
    descriptionZh:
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
      "Next to API keys, install commands, links, or code snippets. Use `split-button` when copying has several variants; use code-block for full code blocks.",
    whenToUseZh:
      "API key、安装命令、链接或代码片段旁。复制有多个变体时用 split-button；完整代码块用 code-block。",
  },
  {
    name: "confirm-morph",
    title: "Confirm Morph",
    description:
      "Destructive button that morphs in place into a confirmation question, a spinner, and a result with Undo.",
    descriptionZh:
      "破坏性按钮在原位变成确认问题、spinner 与带 Undo 的结果。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("confirm-morph"),
    whenToUse:
      "Actions such as delete, revoke access, or discard draft that need in-place confirmation. Do not use it when the consequence needs multiple lines of explanation; use `hold-to-confirm` when accidental activation is nearly impossible.",
    whenToUseZh:
      "删除、撤销访问或丢弃草稿等需要就地确认的动作。后果需要多行说明时不要用它；误触几乎不可能时用 hold-to-confirm。",
  },
  {
    name: "hold-to-confirm",
    title: "Hold to Confirm",
    description:
      "Submits only while held, with the fill tracking press progress and reverting on early release.",
    descriptionZh: "按住才提交，填充跟随按住进度，提前松开则回退。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("hold-to-confirm"),
    whenToUse:
      "Destructive actions such as delete or revoke whose consequences are already visible on screen. Do not use it when instructions must be read first; use `button` for safe, reversible actions.",
    whenToUseZh:
      "删除、撤销等破坏性动作，且后果已经在屏幕上可见。需要先阅读说明时不要用它；安全且可撤销的动作用 button。",
  },
  {
    name: "action-swap",
    title: "Action Swap",
    description:
      "Capsule button that cycles through states and shows pending and failure during async work.",
    descriptionZh:
      "在多个状态间循环的胶囊按钮，异步工作时显示 pending 与失败。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("action-swap"),
    whenToUse:
      "States that switch long-term, such as follow and followed, or send and sent. Use `action-button` for a one-time save result; use `button` when the label does not change.",
    whenToUseZh:
      "关注与已关注、发送与已发送等会长期切换的状态。单次保存结果用 action-button；标签不变时用 button。",
  },
  {
    name: "cart-fly",
    title: "Cart Fly",
    description:
      "Add-to-cart flow that lifts a copy of the product image from its card, arcs it into the cart, updates the count, confirms in place, and falls back cleanly for reduced motion.",
    descriptionZh:
      "加入购物车流程：从商品卡片抬起图片副本，沿弧线飞入购物车，更新数量，在按钮内确认，并为减少动态效果提供直接反馈。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("cart-fly"),
    whenToUse:
      "Product cards or menus where adding an item should visibly connect the chosen object to a persistent cart target. Use `quantity-morph` for changing quantity after an item is already selected; use `action-button` when no spatial handoff is needed.",
    whenToUseZh:
      "商品卡片或菜单中，加入动作需要把所选对象与固定的购物车目标产生可见联系时使用。商品已选中后调整数量用 quantity-morph；不需要空间交接时用 action-button。",
  },
  {
    name: "icon-morph",
    title: "Icon Morph",
    description: "Eight two-state icons that morph instead of switching instantly.",
    descriptionZh: "八个双状态图标，用形变代替直接切换。",
    type: "registry:ui",
    category: "按钮",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("icon-morph"),
    whenToUse:
      "Icon toggles such as menu and close, play and pause, copy and check. Use `copy-button` for a full copy control; use `theme-switcher` for a labeled theme toggle.",
    whenToUseZh:
      "菜单与关闭、播放与暂停、复制与勾选等图标切换。完整复制控件用 copy-button；带文字的主题切换用 theme-switcher。",
  },
  {
    name: "swipe-actions",
    title: "Swipe Actions",
    description: "List rows reveal actions on horizontal swipe and also offer a menu of the same actions.",
    descriptionZh: "列表行横向滑动露出操作，同时提供同名的更多操作菜单。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("swipe-actions"),
    whenToUse:
      "Touch-first three-part lists such as inbox, notifications, or tasks, with one or two quick actions per row. Use inline menus for desktop tables; use `hold-to-confirm` for a single destructive action outside a list.",
    whenToUseZh:
      "触屏优先的三件式列表：收件箱、通知、任务，每行一到两个快速操作。桌面表格用行内菜单；单条破坏性操作且不在列表里时用 hold-to-confirm。",
  },
  {
    name: "reactions",
    title: "Reactions",
    description: "Reaction bar with counts that toggles on tap, with a plus button opening the reaction panel.",
    descriptionZh: "带计数的回应条，点按即切换，加号打开回应面板。",
    type: "registry:ui",
    category: "手势",
    dependencies: ["@radix-ui/react-popover", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("reactions"),
    whenToUse:
      "Lightweight sentiment on comments, posts, or release notes that needs counts and stacked people. Use `action-swap` to express a single long-term state; plain text is enough when only showing counts.",
    whenToUseZh:
      "评论、动态或发布说明上的轻量表态，需要计数与多人叠加。只想表达单一长期状态时用 action-swap；只展示计数时用纯文本即可。",
  },
  {
    name: "dropdown-menu",
    title: "Dropdown Menu",
    description: "Action list anchored to a trigger, with a highlight sliding between options.",
    descriptionZh: "锚定在触发器上的动作列表，一个高亮在选项之间滑动。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("dropdown-menu"),
    whenToUse:
      "A set of commands on a row or card whose trigger should stay visible, such as rename, copy, and delete. Use `split-button` when one action is the default; use `context-menu` for right-click actions on a content object; use `user-menu` for the account entry.",
    whenToUseZh:
      "行或卡片上的一组命令，触发器应当常驻可见，例如重命名、复制与删除。某个动作是默认操作时用 split-button；对内容对象做右键操作时用 context-menu；账户入口用 user-menu。",
  },
  {
    name: "context-menu",
    title: "Context Menu",
    description: "Right-click menu close to the content object that also opens from the keyboard.",
    descriptionZh: "贴近内容对象的右键菜单，同时支持键盘打开。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("context-menu"),
    whenToUse:
      "Secondary actions on files, cards, or rows where no menu button appears on screen, and where a Shift+F10 keyboard entry is needed. Use `dropdown-menu` when the actions deserve a persistent trigger; use `swipe-actions` for touch lists; do not use it when the target needs its own click behavior.",
    whenToUseZh:
      "文件、卡片或行上的次要操作，屏幕上不出现菜单按钮时更安静，并且需要 Shift+F10 键盘入口。动作值得常驻触发器时用 dropdown-menu；触屏列表用 swipe-actions；目标自己需要点击行为时不要用它。",
  },
  {
    name: "user-menu",
    title: "User Menu",
    description:
      "Account menu behind the avatar: identity, account entries, theme, and sign out, becoming a bottom sheet on narrow screens.",
    descriptionZh:
      "头像后的账户菜单：身份、账户入口、主题与退出登录，窄屏变成底部抽屉。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("user-menu"),
    whenToUse:
      "The single account entry in the app header, gathering identity, account links, theme, and sign out, automatically becoming a bottom sheet on narrow screens. Use `dropdown-menu` for generic command lists; use a standalone theme toggle when only light and dark switching is needed.",
    whenToUseZh:
      "应用顶栏唯一的账户入口，集中身份、账户链接、主题与退出登录，窄屏自动变成底部抽屉。通用命令列表用 dropdown-menu；只需要深浅色切换时用独立的主题切换控件。",
  },
  {
    name: "input",
    title: "Input",
    description:
      "Single-line text input with label, description, and error messaging, where numbers in helper text scroll to update.",
    descriptionZh:
      "单行文本输入，标签、描述与错误提示齐全，辅助文案中的数字会滚动更新。",
    type: "registry:ui",
    status: "stable",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("input"),
    whenToUse:
      "Single-line values such as name, email, or title in forms that need errors and hints nearby. Use `textarea` for multiline content; use `inline-edit` for fields that are read often and renamed in place.",
    whenToUseZh:
      "表单里的姓名、邮箱、标题等单行取值，需要错误与说明就近呈现。多行内容用 textarea；读多写少、就地重命名的字段用 inline-edit。",
  },
  {
    name: "form-field",
    title: "Form Field",
    description:
      "Wraps any control with a label, a required or optional marker, a hint and a character count, swapping errors onto a reserved line so the form never shifts.",
    descriptionZh:
      "把任意控件包裹成带标签、必填/可选标记、提示与字数统计的字段，错误在预留行就地切换，表单不位移。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("form-field"),
    whenToUse:
      "Every labelled control in a form that needs a consistent label, hint, character count and validation messaging, wrapping a native input, textarea, select or a composed control. Use `input` for a single standalone field with a fixed label; use `inline-edit` for in-place value editing; use a fieldset and legend to describe grouped choices such as radio groups.",
    whenToUseZh:
      "表单里需要统一标签、提示、字数与校验消息的带标签控件，可包裹原生 input、textarea、select 或组合控件。单个固定标签的独立字段用 input；就地编辑取值用 inline-edit；单选组等分组选择用 fieldset/legend 描述整组。",
  },
  {
    name: "textarea",
    title: "Textarea",
    description:
      "Multiline text input for notes, bios, and longer content, with optional live character count.",
    descriptionZh:
      "多行文本输入，用于备注、简介与较长内容，可带实时字数统计。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("textarea"),
    whenToUse:
      "Free-form multiline text such as bios, notes, or feedback, especially suited to a live character count. Use `input` for single-line values; use the multiline mode of `inline-edit` for paragraphs edited in place on the page.",
    whenToUseZh:
      "简介、备注、反馈等自由多行文本，尤其适合实时字数统计。单行取值用 input；页面上就地编辑的段落用 inline-edit 的多行模式。",
  },
  {
    name: "password-field",
    title: "Password Field",
    description:
      "Password input with a show and hide toggle, where the eye icon expresses the current state through a slash.",
    descriptionZh:
      "带显示与隐藏切换的密码输入，眼睛图标通过划线表达当前状态。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("password-field"),
    whenToUse:
      "Sensitive input that needs temporary reveal, such as sign in or confirm password. Use `password-strength` when creating or changing a password with strength feedback; use `input` for non-sensitive values.",
    whenToUseZh:
      "登录、确认密码等需要临时查看的敏感输入。创建或修改密码、需要强度反馈时用 password-strength；非敏感值用 input。",
  },
  {
    name: "password-strength",
    title: "Password Strength",
    description:
      "New-password input with a four-segment strength meter, a rules checklist, and strength copy that changes as you type.",
    descriptionZh:
      "新建密码输入，含四段强度计、规则清单与随输入变化的强度文案。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("password-strength"),
    whenToUse:
      "Sign up and password changes where rules light up one by one as you type. Use `password-field` for sign in; use `progress` for progress display unrelated to passwords.",
    whenToUseZh:
      "注册与修改密码，规则需要随输入逐条点亮。登录用 password-field；与密码无关的进度展示用 progress。",
  },
  {
    name: "search-field",
    title: "Search Field",
    description:
      "Controlled search input where the clear button scales in within a fixed slot so the field width does not jump.",
    descriptionZh:
      "受控搜索输入，清空按钮在固定槽位内缩放出现，字段宽度不跳动。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("search-field"),
    whenToUse:
      "Filtering the visible list, table, or board in place. Use `expanding-search` for tight page-header search; use a dropdown or combobox when search determines a form value.",
    whenToUseZh:
      "就地过滤可见的列表、表格或看板。空间紧张的页头搜索用 expanding-search；搜索用于确定表单取值时用下拉或组合框。",
  },
  {
    name: "expanding-search",
    title: "Expanding Search",
    description:
      "Icon expands into a search box that shows grouped results, suggestions, and a sliding highlight below while typing.",
    descriptionZh:
      "图标展开成搜索框，输入时在下方展示分组结果、建议与滑动高亮。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expanding-search"),
    whenToUse:
      "Page headers or toolbars with tight space that still need result previews and quick jumps. Use `search-field` to filter the current list in place; use a command palette for cross-app command search.",
    whenToUseZh:
      "页头或工具栏空间紧张，但需要结果预览与快速跳转。就地过滤当前列表用 search-field；跨应用命令搜索用命令面板。",
  },
  {
    name: "inline-edit",
    title: "Inline Edit",
    description:
      "Text turns into an input in place, saves optimistically, and rolls back with a retry on failure.",
    descriptionZh:
      "文本原位变成输入框，乐观保存，失败时回滚并提供重试。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("inline-edit"),
    whenToUse:
      "A single title or description that is read often and edited rarely, such as a project name. Use a regular form with input / textarea when multiple fields must submit together; use input when the field should always look editable.",
    whenToUseZh:
      "读多写少的单个标题或描述，例如项目名称。多个字段需要一起提交时用普通表单与 input / textarea；字段应始终看起来可编辑时也用 input。",
  },
  {
    name: "number-field",
    title: "Number Field",
    description:
      "Numeric input with bounds, step buttons, rolling digits, and a scrub-to-adjust label.",
    descriptionZh:
      "有上下界的数字输入，带步进按钮、滚动数字与拖动标签微调。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("number-field"),
    whenToUse:
      "Numbers with bounds that need precise values, such as seats or quantity. Use a slider when only an approximate position matters; use `input` for digit strings such as phone numbers or postal codes.",
    whenToUseZh:
      "座位数、数量等有上下界、需要精确取值的数字。只要大致位置时用滑块；电话、邮编这类数字串用 input。",
  },
  {
    name: "money-input",
    title: "Money Input",
    description:
      "Money input with live thousands separators, stable width, and rolling digits that outputs minor currency units.",
    descriptionZh:
      "金额输入：实时千分位、稳定宽度、滚动数字，输出最小货币单位。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("money-input"),
    whenToUse:
      "Amounts typed by users for payment, transfer, or budget, especially when switching currency or adding quick amounts. Use `number-field` for non-currency numbers; use a slider to pick a price from a range.",
    whenToUseZh:
      "支付、转账、预算等由用户手输的金额，尤其需要切换币种或快捷加数。非货币数字用 number-field；从区间挑选价格用滑块。",
  },
  {
    name: "phone-input",
    title: "Phone Input",
    description:
      "Phone input with a country selector that formats as you type and outputs E.164.",
    descriptionZh: "电话输入：国家选择器、随输入格式化，输出 E.164。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("phone-input"),
    whenToUse:
      "Forms in sign up, checkout, or two-factor setup that need international numbers stored as E.164. Use the tel type of `input` when only free text is stored and numbers are never dialed; use a separate control for verification codes.",
    whenToUseZh:
      "注册、结算、双因素设置中需要国际号码并落库为 E.164 的表单。只存自由文本、从不拨号时用 input 的 tel 类型；验证码用独立控件。",
  },
  {
    name: "scrub-input",
    title: "Scrub Input",
    description: "Design-tool-style numeric input that adjusts by dragging the label and accepts expressions and units.",
    descriptionZh: "设计工具式数字输入：拖动标签微调，可输入算式与单位。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("scrub-input"),
    whenToUse:
      "Values in property panels such as position, size, rotation, or opacity that need both scrub adjustment and precise entry. Use `number-field` for plain form numbers with plus and minus buttons; use a slider when the range is the focus.",
    whenToUseZh:
      "属性面板里的位置、尺寸、旋转、透明度等既要拖动微调又要精确输入的值。普通表单的加减按钮数字用 number-field；关注范围用滑块。",
  },
  {
    name: "tag-input",
    title: "Tag Input",
    description: "Turns short text into removable tags, with keyboard selection and duplicate warnings.",
    descriptionZh: "把短文本变成可删除的标签，支持键盘挑选与去重提示。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tag-input"),
    whenToUse:
      "User-added short value lists such as tags, keywords, or emails. Use multi-select or `chip-group` when values come from fixed options; use `input` when there is only one value.",
    whenToUseZh:
      "标签、关键词、邮箱等由用户自由添加的短值列表。取值来自固定选项时用多选或 chip-group；只有一个值时用 input。",
  },
  {
    name: "mention-input",
    title: "Mention Input",
    description:
      "Multiline input that supports @ people and # channels, with mentions kept as whole tokens that can be serialized.",
    descriptionZh:
      "支持 @ 人与 # 频道的多行输入，提及作为整体 token 并可序列化。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("mention-input"),
    whenToUse:
      "Inputs for comments, replies, or task descriptions that need @ people and # channels while preserving reference ids. Use `textarea` for plain notes; use `tag-input` for a standalone list of tags.",
    whenToUseZh:
      "评论、回复、任务描述里需要 @ 人、# 频道并保留引用 id 的输入。纯文本备注用 textarea；独立的一串标签用 tag-input。",
  },
  {
    name: "shortcut-recorder",
    preview: { strategy: "isolated" },
    title: "Shortcut Recorder",
    description:
      "Records key combos as keycaps, with conflict hints, key display, and a searchable cheat sheet.",
    descriptionZh:
      "把按键组合录制为键帽，带冲突提示、按键展示与可搜索速查表。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("shortcut-recorder"),
    whenToUse:
      "Remapping shortcuts in settings, or using ShortcutList for a cheat sheet and ShortcutKbd to show keys in menus and hints. Use ShortcutKbd directly when only showing fixed combos; do not use it for touch-only products.",
    whenToUseZh:
      "设置页重映射快捷键，或用 ShortcutList 做速查表、ShortcutKbd 在菜单与提示里展示按键。只展示固定组合时直接用 ShortcutKbd；纯触屏产品不要用它。",
  },
  {
    name: "select",
    title: "Select",
    description:
      "Compact dropdown select where the current value scrolls with the list direction and the menu matches the trigger width.",
    descriptionZh:
      "紧凑的下拉选择：当前值随列表方向滚动，菜单贴合触发器宽度。",
    type: "registry:ui",
    status: "stable",
    category: "选择",
    dependencies: ["@radix-ui/react-select", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("select"),
    whenToUse:
      "Single selection from short fixed lists such as region, sort, or status, submitted natively with the form. Use `combobox` for long lists or type-to-filter; use `multi-select` when multiple values are allowed.",
    whenToUseZh:
      "地区、排序、状态等固定短列表的单选，且需要随表单原生提交。列表很长或需要输入筛选时用 combobox；可以多选时用 multi-select。",
  },
  {
    name: "combobox",
    title: "Combobox",
    description:
      "Single-select field that can search and select directly in the input, with result height changing smoothly.",
    descriptionZh:
      "可以在输入框里直接搜索并选择的单选字段，结果高度随之平滑变化。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("combobox"),
    whenToUse:
      "Single selection from long lists such as time zones, cities, or members where users prefer typing a keyword. Use `select` for a dozen fixed options without typing; use `input` for free text.",
    whenToUseZh:
      "时区、城市、成员等长列表的单选，用户更愿意输入关键字。只有十来个固定选项且无需输入时用 select；自由文本用 input。",
  },
  {
    name: "multi-select",
    title: "Multi Select",
    description:
      "Multi-select from a fixed list with selected items shown as chips and overflow folded into a +N count.",
    descriptionZh:
      "从固定列表里多选，选中项以 chip 呈现，超出部分收进 +N 计数。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("multi-select"),
    whenToUse:
      "Compact fields that select multiple values from fixed options, such as tags, assignees, or visibility. Use `chip-group` when there are few options that should stay visible; use `tag-input` when users type values freely.",
    whenToUseZh:
      "标签、负责人、可见范围等从固定选项中多选的紧凑字段。选项很少且应常驻可见时用 chip-group；值由用户自由输入时用 tag-input。",
  },
  {
    name: "morph-select",
    title: "Morph Select",
    description:
      "Select whose trigger expands into an options panel, with a gliding highlight, groups, type-ahead, and optional search.",
    descriptionZh:
      "触发器展开成选项面板的选择器，带滑行高亮、分组、type-ahead 与可选搜索。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("morph-select"),
    whenToUse:
      "Grouped selection with dozens to hundreds of options in property panels or settings, where the expand motion itself should make spatial relationships clear. Use `select` for few options; use `combobox` when typing is the main way to find results.",
    whenToUseZh:
      "属性面板、设置项里几十到几百个选项的分组选择，希望展开动作本身有明确的空间关系。选项少用 select；主要靠打字检索时用 combobox。",
  },
  {
    name: "quantity-morph",
    title: "Quantity Morph",
    description:
      "Add button that expands into a quantity stepper under the pointer, rolls each digit, keeps the plus anchored, bounds the value, and removes smoothly at minimum.",
    descriptionZh:
      "加入按钮在原地展开为数量步进器，逐位滚动数字，加号保持锚定，限制最小与最大值，并在最小值时平滑移除。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("quantity-morph"),
    whenToUse:
      "A compact add-to-order control where the first press reveals quantity and later presses adjust it in place. Use `cart-fly` when the item needs to fly to a cart; use `number-field` when the value is entered as form data rather than selected from a menu.",
    whenToUseZh:
      "紧凑的加入订单控件，第一次按下后显露数量，后续按下在原地调整。需要飞入购物车时用 cart-fly；把数量作为表单数据输入而不是从菜单选择时用 number-field。",
  },
  {
    name: "chip-group",
    title: "Chip Group",
    description:
      "Filter chips that toggle anytime, with a check morph when selected and long lists folded into +N more.",
    descriptionZh:
      "可随时开关的筛选 chip：选中时勾选形变，长列表折叠为 +N more。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("chip-group"),
    whenToUse:
      "Faceted filters that stay visible, such as topics, status, or tags. Use `multi-select` when space is tight and options belong in a popover; use `checkbox` for multiple checks submitted in a form.",
    whenToUseZh:
      "主题、状态、标签等常驻可见的多面筛选。空间紧张、选项需要收进弹层时用 multi-select；表单里需要提交的多个勾选用 checkbox。",
  },
  {
    name: "switch",
    title: "Switch",
    description: "Setting that takes effect immediately, with the thumb stretching while pressed and springing into place on release.",
    descriptionZh: "立即生效的开关，滑块按下时拉伸，松手后弹簧落位。",
    type: "registry:ui",
    status: "stable",
    category: "开关",
    dependencies: ["@radix-ui/react-switch", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("switch"),
    whenToUse:
      "On and off settings that take effect immediately, such as notifications or public visibility. Use `checkbox` for multi-select applied on submit; use `radio-group` for a few mutually exclusive options.",
    whenToUseZh:
      "设置项里立即生效的开与关，例如通知与公开范围。表单中随提交一起生效的多选用 checkbox；少量互斥选项用 radio-group。",
  },
  {
    name: "checkbox",
    title: "Checkbox",
    description: "Binary choice whose check mark morphs into a dash when indeterminate.",
    descriptionZh: "二元选择，勾选标记在半选时形变为横线。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["@radix-ui/react-checkbox", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("checkbox"),
    whenToUse:
      "Form items that can be checked independently, or indeterminate states such as select all. Use `switch` for settings that apply immediately; use `radio-group` for a few mutually exclusive options.",
    whenToUseZh:
      "表单里可独立勾选的多项，或「全选」这类半选状态。立即生效的设置用 switch；少量互斥选项用 radio-group。",
  },
  {
    name: "radio-group",
    title: "Radio Group",
    description: "A set of always visible radio options with a highlight bar gliding between them.",
    descriptionZh: "一组始终可见的单选，高亮条在选项之间滑行。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("radio-group"),
    whenToUse:
      "Two to five visible, mutually exclusive options that need explanation. Use `select` and `combobox` when there are many options or filtering by typing is needed; use `radio-cards` when prices or icons are needed.",
    whenToUseZh:
      "2 到 5 个互斥且需要说明的可见选项。选项很多或需要输入筛选时用 select 与 combobox；需要价格或图标时用 radio-cards。",
  },
  {
    name: "radio-cards",
    title: "Radio Cards",
    description: "Selectable option cards with a selection ring gliding between cards and slots for price and description.",
    descriptionZh: "可选择的选项卡片，选中环在卡片之间滑行，带价格与说明槽位。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("radio-cards"),
    whenToUse:
      "Single selection that needs price, icon, or multiline description, such as plans or delivery methods. Use `radio-group` when there is only one line of text; use `chip-group` when multiple selection is allowed.",
    whenToUseZh:
      "套餐、配送方式等需要价格、图标或多行说明的单选。只有一行文字时用 radio-group；可多选时用 chip-group。",
  },
  {
    name: "segmented-control",
    title: "Segmented Control",
    description: "2 to 5 segment control for switching views, with the selection block gliding with the choice.",
    descriptionZh: "2 到 5 个视图之间切换的分段控件，选中块随选择滑行。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("segmented-control"),
    whenToUse:
      "A few views of the same data, such as list and grid. Use `tabs` when the whole content is replaced; use `toggle-group` for independent pressable actions.",
    whenToUseZh:
      "同一份数据的少量视图切换，例如列表与网格。整块内容需要替换时用 tabs；独立的可按下动作用 toggle-group。",
  },
  {
    name: "toggle-group",
    title: "Toggle Group",
    description: "Single-row icon or text toggles whose press fill glides between options or fades in individually.",
    descriptionZh: "单行图标或文字开关，按压填充在选项之间滑行或各自淡入。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toggle-group"),
    whenToUse:
      "Editor toolbar actions that stay pressed, such as bold or align. Use `segmented-control` for mutually exclusive view switching; use `button` for one-time commands.",
    whenToUseZh:
      "编辑器工具条里的加粗、对齐等可保持按下的动作。互斥的视图切换用 segmented-control；一次性命令用 button。",
  },
  {
    name: "rating",
    title: "Rating",
    description: "Star rating with half stars, clearing, and copy that scrolls with the value.",
    descriptionZh: "星级评分，支持半星、清除与随数值滚动的文案。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("rating"),
    whenToUse:
      "Collecting one-to-five-point reviews. Use `number-field` when precise values are needed; use static icons plus text when only showing results.",
    whenToUseZh:
      "收集一到五分的评价。需要精确数值时用 number-field；只展示结果时用静态图标加文字。",
  },
  {
    name: "billing-toggle",
    title: "Billing Toggle",
    description: "Monthly and yearly period toggle where price digits roll to the new amount.",
    descriptionZh: "按月与按年的周期切换，价格数字滚动到新金额。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("billing-toggle"),
    whenToUse:
      "Billing period switching on pricing pages, scrolling in sync with prices. Use `switch` for binary settings unrelated to price; use `segmented-control` for more than two periods.",
    whenToUseZh:
      "定价页的计费周期切换，并与价格同步滚动。与价格无关的二元设置用 switch；多于两个周期用 segmented-control。",
  },
  {
    name: "slider",
    title: "Slider",
    description:
      "Drag along a track to pick a value or range, with the thumb following the pointer, bouncing at bounds, and a rolling number bubble while dragging.",
    descriptionZh:
      "在轨道上拖动取值或取区间，滑钮跟手、越界回弹，拖动时浮出滚动数字气泡。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("slider"),
    whenToUse:
      "Scenarios that need one or a pair of values such as volume, brightness, or filter thresholds, where the process of picking should be perceptible. Use `number-field` when users enter precise values; use `segmented-control` for a few discrete options.",
    whenToUseZh:
      "音量、亮度、筛选阈值等需要一个或一对数值的场景，取值过程本身需要可感知。精确数值由用户输入时用 number-field；离散的少量选项用 segmented-control。",
  },
  {
    name: "elastic-slider",
    title: "Elastic Slider",
    description:
      "Single-value slider whose track stretches like rubber past its bounds and springs back on release, with detents and a swinging value label.",
    descriptionZh:
      "越界时轨道像橡胶一样被拉长、松手回弹的单值滑块，带卡点与摆动的数值标签。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("elastic-slider"),
    whenToUse:
      "Single-value adjustment in settings panels where the feel should be the focus. Use `slider` when a range, tick labels, or tighter form density is needed; use `ruler-slider` for fine values along a scale.",
    whenToUseZh:
      "设置面板里希望手感成为主角的单值调节。需要区间、刻度标签或表单密度更高时用 slider；以刻度尺为主的精细取值用 ruler-slider。",
  },
  {
    name: "range-histogram-slider",
    title: "Range Histogram Slider",
    description:
      "Price range slider layered over a data histogram, with bars inside the range highlighted and release snapping to bar edges.",
    descriptionZh:
      "叠在数据直方图上的价格区间滑块，区间内的柱子高亮，松手落在柱体边缘。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("range-histogram-slider"),
    whenToUse:
      "Range filtering with real distribution data such as price or area, where users need to see where the data clusters. Use `slider` without distribution data; use `window-range` for time windows.",
    whenToUseZh:
      "价格、面积等有真实分布数据的区间筛选，用户需要看到数据集中在哪。没有分布数据时用 slider；时间窗口用 window-range。",
  },
  {
    name: "ruler-slider",
    title: "Ruler Slider",
    description:
      "Single-value slider where the ruler moves under a fixed pointer, with inertia, snapping, and a large rolling readout.",
    descriptionZh:
      "刻度尺在固定指针下滑动的单值滑块，带惯性、吸附与大号滚动读数。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("ruler-slider"),
    whenToUse:
      "Values that need precision to a single tick, such as height, duration, or amounts, where the readout itself is important. Use `slider` for coarse adjustment; use `lens-range` for ranges.",
    whenToUseZh:
      "身高、时长、额度等需要精细到单个刻度的取值，读数本身就是重要信息。粗略调节用 slider；区间用 lens-range。",
  },
  {
    name: "window-range",
    title: "Window Range",
    description:
      "Time window over an area chart: drag either end to zoom, drag the middle to pan, fling for inertial glide, with date readouts rolling.",
    descriptionZh:
      "面积图上的时间窗口：拖动两端缩放、拖动中间平移、甩动后惯性滑行，日期读数滚动更新。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("window-range"),
    whenToUse:
      "Selecting a time window in analytics reports while seeing the data shape. Use the date picker to pick exact dates from a calendar; use `slider` when there is no data curve to show.",
    whenToUseZh:
      "分析报表里选择时间窗口，同时需要看到数据形状的场景。按日历挑选精确日期用日期选择器；没有数据曲线可展示时用 slider。",
  },
  {
    name: "lens-range",
    title: "Lens Range",
    description:
      "Dual-thumb range over dense ticks where ticks near a thumb magnify like a dock, presets form magnetic detents, and bubbles merge when they meet.",
    descriptionZh:
      "细密刻度组成的双滑钮区间，滑钮附近的刻度像 dock 一样放大，预设值形成磁吸卡点，气泡在相遇时合并。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("lens-range"),
    whenToUse:
      "Ranges such as salary or budget that must align with a few reference values. Use `slider` for ordinary single values or form-dense ranges; use `ruler-slider` for precise single values along a ruler.",
    whenToUseZh:
      "薪资、预算等区间需要与几个参考值对齐时。普通单值或表单密度高的区间用 slider；沿刻度尺精确取单值用 ruler-slider。",
  },
  {
    name: "calendar",
    title: "Calendar",
    description:
      "Inline month calendar with arrow month switching, a sliding selection mark, and dates disabled by range and rules.",
    descriptionZh:
      "内联月历：箭头切换月份、滑动的选中标记，可按范围与规则禁用日期。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      {
        path: "registry/uiora/calendar/calendar.tsx",
        target: "components/uiora/calendar/calendar.tsx",
        type: "registry:ui",
      },
      {
        path: "registry/uiora/calendar/calendar.module.css",
        target: "components/uiora/calendar/calendar.module.css",
        type: "registry:file",
      },
      {
        path: "registry/uiora/lib/use-today.ts",
        target: "components/uiora/lib/use-today.ts",
        type: "registry:lib",
      },
    ],
    whenToUse:
      "Scenarios such as booking or scheduling that need the whole month visible at all times. Use `date-picker` to pick one date inside a popover; use `date-range-picker` for a start and end range.",
    whenToUseZh:
      "预订、排期等需要始终看到整月的场景。只在弹层里挑一个日期用 date-picker；要选起止区间用 date-range-picker。",
  },
  {
    name: "date-picker",
    title: "Date Picker",
    description: "Field-style date selection that expands into a month calendar, with date readouts rolling segment by segment.",
    descriptionZh: "字段样式的日期选择：展开月历，日期读数逐段滚动。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/calendar"],
    files: ui("date-picker"),
    whenToUse:
      "Start or due dates in forms that need localized formats and optional range limits. Use `calendar` when the whole month should stay visible; use `date-range-picker` for a start and end range.",
    whenToUseZh:
      "表单里的开始日期、截止日期，需要本地化格式与可选范围限制。需要常驻整月用 calendar；起止区间用 date-range-picker。",
  },
  {
    name: "date-range-picker",
    title: "Date Range Picker",
    description:
      "Range picker whose trigger expands into a two-month panel, with preset shortcuts and a stretched range highlight.",
    descriptionZh:
      "从触发器展开成双月面板的区间选择器，带预设快捷项与拉伸的区间高亮。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      {
        path: "registry/uiora/date-range-picker/date-range-picker.tsx",
        target: "components/uiora/date-range-picker/date-range-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "registry/uiora/date-range-picker/date-range-picker.module.css",
        target: "components/uiora/date-range-picker/date-range-picker.module.css",
        type: "registry:file",
      },
      {
        path: "registry/uiora/lib/use-today.ts",
        target: "components/uiora/lib/use-today.ts",
        type: "registry:lib",
      },
    ],
    whenToUse:
      "Start and end dates in reports, filters, or booking. Use `date-picker` for a single day; use `calendar` when an inline persistent month view is needed.",
    whenToUseZh:
      "报表、筛选、预订里的起止日期。只选单日用 date-picker；需要内联常驻月历时用 calendar。",
  },
  {
    name: "time-picker",
    title: "Time Picker",
    description:
      "List of times at fixed minute steps, with the time on the trigger rolling like a clock.",
    descriptionZh:
      "按固定分钟步长的时刻列表，触发器上的时间像时钟一样滚动。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("time-picker"),
    whenToUse:
      "Specific times within a day for meetings or reminders, stored as 24-hour HH:mm values. Use `date-picker` when a date is needed; use `input` when any time text is allowed.",
    whenToUseZh:
      "会议、提醒等一天内的具体时刻，值以 24 小时 HH:mm 保存。需要日期用 date-picker；允许任意时间输入时用 input。",
  },
  {
    name: "color-picker",
    title: "Color Picker",
    description:
      "Color swatch expands into a picker: saturation area, hue and alpha sliders, format switching, contrast readout, and saved colors.",
    descriptionZh:
      "色块展开成取色器：饱和区、色相与透明度滑道、格式切换、对比度读数与收藏色。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("color-picker"),
    whenToUse:
      "Scenarios that need precise colors, such as theme or tag colors. Use `chip-group` to choose among preset colors; still use it when alpha and format conversion are needed.",
    whenToUseZh:
      "主题色、标签色等需要精确取值的场景。只在一组预设色中选择时用 chip-group；需要 alpha 与格式转换时仍用它。",
  },
  {
    name: "emoji-picker",
    title: "Emoji Picker",
    description:
      "Full emoji picker with instant search, categories synced to scroll, skin tones, recent use, and a virtualized grid.",
    descriptionZh:
      "完整表情选择器：即时搜索、随滚动同步的分类、肤色、最近使用与虚拟化网格。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      {
        path: "registry/uiora/emoji-picker/emoji-picker.tsx",
        target: "components/uiora/emoji-picker/emoji-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "registry/uiora/emoji-picker/emoji-picker.module.css",
        target: "components/uiora/emoji-picker/emoji-picker.module.css",
        type: "registry:file",
      },
      {
        path: "registry/uiora/emoji-picker/emoji-data.ts",
        target: "components/uiora/emoji-picker/emoji-data.ts",
        type: "registry:file",
      },
    ],
    whenToUse:
      "Message inputs, comment boxes, statuses, or page icons that need a full emoji set and search. Use `reactions` for a few fixed reactions; use `select` for a short fixed list.",
    whenToUseZh:
      "消息输入框、评论框、状态或页面图标等需要完整表情集与搜索的场景。少量固定回应用 reactions；短固定列表用 select。",
  },
  {
    name: "rich-text-editor",
    title: "Rich Text Editor",
    description:
      "Lightweight rich text editor with Markdown shortcuts, a format popover that follows the selection, a slash insert menu, and clean HTML and Markdown output.",
    descriptionZh:
      "轻量富文本编辑器：Markdown 快捷键、跟随选区的格式浮层、斜杠插入菜单，输出干净的 HTML 与 Markdown。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("rich-text-editor"),
    whenToUse:
      "Body text for comments, notes, or articles that needs headings, lists, quotes, and links. Use `textarea` for plain text; use `mention-input` when the only structure is @ mentions; use code-block to display code.",
    whenToUseZh:
      "评论、笔记、文章这类需要标题、列表、引用与链接的正文。纯文本用 textarea；唯一的结构是 @ 提及时用 mention-input；展示代码用 code-block。",
  },
  {
    name: "signature-pad",
    title: "Signature Pad",
    description:
      "Handwritten signature pad with stroke width varying by speed, undo, clear, replay, and PNG / SVG export.",
    descriptionZh:
      "手写签名板：笔迹随速度变粗细，支持撤销、清除、回放与 PNG / SVG 导出。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("signature-pad"),
    whenToUse:
      "Scenarios that need handwritten strokes, such as contracts, receipts, or authorizations. Use `input` to just confirm a name; use `file-dropzone` for existing scans; use `hold-to-confirm` for a simple guard against accidental taps.",
    whenToUseZh:
      "合同、签收、授权这类需要手写笔迹的场景。只是确认姓名用 input；已有扫描件时用 file-dropzone；单纯防误触的确认用 hold-to-confirm。",
  },
  {
    name: "file-dropzone",
    title: "File Dropzone",
    description:
      "Upload area for dropping, selecting, or pasting files, with per-file progress, retry, and a collapsible list.",
    descriptionZh:
      "拖放、选择或粘贴文件的上传区，带逐文件进度、重试与折叠列表。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("file-dropzone"),
    whenToUse:
      "Attachments, receipts, or bulk assets that need upload progress. Use a native input type=file when only opening the system picker once; use `empty-state` for the sole call to action on an empty page.",
    whenToUseZh:
      "附件、凭证、批量素材等需要上传进度的场景。只弹一次系统选择框时用原生 input type=file；空页面上唯一的行动入口用 empty-state。",
  },
  {
    name: "avatar-upload",
    title: "Avatar Upload",
    description:
      "Click or drop a photo to zoom it in place into a circular crop surface, then drag and zoom to upload through a progress ring with retry on failure.",
    descriptionZh:
      "点击或拖入照片后原地放大成圆形裁剪台，拖动与缩放后经进度环上传，失败可重试。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("avatar-upload"),
    whenToUse:
      "Profile photos, team avatars, or organization logos that need only one square image. Use `file-dropzone` for multi-file or document uploads; use `avatar` to only display an avatar; use a dedicated cropping tool for free aspect ratios.",
    whenToUseZh:
      "个人资料、团队头像、组织标识这类只需要一张方形图片的场景。多文件或文档上传用 file-dropzone；只展示头像用 avatar；需要自由裁切比例用专用裁剪工具。",
  },
  {
    name: "tabs",
    title: "Tabs",
    description:
      "Peer view switching under the same object, with a shared sliding selection block and panels that slide by direction and morph in height.",
    descriptionZh:
      "同一对象下的对等视图切换，共享滑动选中块，面板带方向滑动与高度形变。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["@radix-ui/react-tabs", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tabs"),
    whenToUse:
      "Peer views of the same object (overview, activity, settings), and panels of differing height that need elastic transitions. Use `segmented-control` for compact value switching; use `accordion` for sectioned content read in order.",
    whenToUseZh:
      "同一对象的对等视图（概览、动态、设置），以及面板高度不一、需要弹性过渡的场景。紧凑的取值切换用 segmented-control；顺序阅读的分段内容用 accordion。",
  },
  {
    name: "breadcrumb",
    title: "Breadcrumb",
    description: "Hierarchy path navigation where the last item is the current page and new levels slide in from the left.",
    descriptionZh: "层级路径导航，最后一项为当前页，新增层级从左侧滑入。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("breadcrumb"),
    whenToUse:
      "Showing where a page sits in the hierarchy, or client paths that drill down in place such as file browsing. Use tree-view to browse a whole hierarchy; use `tabs` to switch peer views.",
    whenToUseZh:
      "展示页面在层级中的位置，或文件浏览这类需要在原地下钻的客户端路径。浏览整棵层级用 tree-view；切换同级视图用 tabs。",
  },
  {
    name: "pagination",
    title: "Pagination",
    description: "Five-page window with previous and next, where the current-page marker moves with the selection.",
    descriptionZh: "五格页码窗口与前后翻页，当前页标记随选择移动。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("pagination"),
    whenToUse:
      "Paginated server results and long tables. Use carousel for slideshows; timelines with continuous scroll do not page.",
    whenToUseZh:
      "分页的服务端结果与长表格。浏览幻灯片用 carousel；连续滚动的时间线不翻页。",
  },
  {
    name: "mega-menu-morph",
    title: "Mega Menu Morph",
    description:
      "Site header that shares one floating panel, morphing the panel and sliding content by direction when switching sections, and folding into an accordion on narrow screens.",
    descriptionZh:
      "共享一块浮层面板的站点页头，切换分区时面板形变、内容按方向滑入，窄屏折叠为手风琴面板。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("mega-menu-morph"),
    whenToUse:
      "Top navigation of marketing or product sites with 3 to 6 sections, each with several destinations worth explaining. Use `dropdown-menu` for a single action list; use a sidebar for in-app view switching.",
    whenToUseZh:
      "营销站或产品站的顶部导航，3 到 6 个分区、每个分区有值得说明的多个目的地。单个动作列表用 dropdown-menu；应用内视图切换用侧边栏。",
  },
  {
    name: "toc-progress",
    title: "Toc Progress",
    description:
      "Table of contents that advances with reading: a polyline crossing nested headings, stroke filled by scroll, and remaining reading time.",
    descriptionZh:
      "随阅读推进的目录：折线穿过嵌套标题、按滚动填充描边，并显示剩余阅读时间。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toc-progress"),
    whenToUse:
      "Tables of contents for long documents, guides, or changelogs. Use `tabs` for peer alternative views; use a plain anchor list when there are fewer than four headings.",
    whenToUseZh:
      "文档、指南、变更日志这类长文的目录。同级替代视图用 tabs；不足四个标题时用普通锚点列表。",
  },
  {
    name: "accordion",
    title: "Accordion",
    description:
      "A column of collapsible sections that expands one at a time, with the header arrow rotating with state and a smooth height transition.",
    descriptionZh:
      "一列可折叠的分区，同一时间只展开一项，标题箭头随展开状态旋转，带平滑高度过渡。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["@radix-ui/react-accordion", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("accordion"),
    whenToUse:
      "A column of collapsible content such as FAQs or settings groups that expands one at a time. Use expandable cards to expand several at once; lay out directly when content is too short to collapse.",
    whenToUseZh:
      "常见问题、设置分组等一列可折叠内容，同一时间只展开一项。需要同时展开多项时用可展开卡片；内容很短无需折叠时直接排版。",
  },
  {
    name: "expandable-card",
    title: "Expandable Card",
    description:
      "A card whose header expands in place to reveal details, growing wider and taller and returning to a compact shape when collapsed.",
    descriptionZh:
      "一张卡片，点击标题区就地展开补充详情，卡片随之变宽变高，收起时恢复紧凑外形。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expandable-card"),
    whenToUse:
      "List items that expand more information in place without navigating, such as members, invoices, or tasks. Navigate instead when details need a separate page; use expandable text for plain text collapsing.",
    whenToUseZh:
      "列表里需要就地展开更多信息而不跳转的条目，例如成员、账单或任务。详情需要独立页面时改为跳转；纯文本折叠用可展开文本。",
  },
  {
    name: "expandable-text",
    title: "Expandable Text",
    description:
      "Long text truncated by line count with a soft fade on the last line, an expand and collapse toggle whose label changes with state and appears only when content truly overflows.",
    descriptionZh:
      "长文本按行数截断，末行柔化淡出，提供展开与收起，按钮文案随状态切换且只在真正溢出时出现。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expandable-text"),
    whenToUse:
      "Potentially long paragraphs such as comments, bios, or terms that occupy a few lines and expand on demand. Lay out directly when the full text should show; use expandable cards for multi-section structured content.",
    whenToUseZh:
      "评论、简介、条款这类可能很长的段落，只占几行、按需展开。整段都要展示时直接排版；多段结构化内容用可展开卡片。",
  },
  {
    name: "resizable-panels",
    title: "Resizable Panels",
    description:
      "Draggable multi-column layout with adjustable, collapsible columns, a separator that supports keyboard resizing, and live size hints.",
    descriptionZh:
      "可拖拽分隔的多栏布局，栏宽可调、可折叠，分隔条支持键盘调整并带实时尺寸提示。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("resizable-panels"),
    whenToUse:
      "Workbenches such as mail clients, editors, or inspectors that need user-defined column widths. Use a plain grid for fixed widths; use tabs or collapsible panels when there are many columns and the whole layout must rearrange.",
    whenToUseZh:
      "邮件客户端、编辑器、检查器这类需要用户自定栏宽的工作台。固定栏宽用普通网格；栏数很多、需要整体重排时用标签或折叠面板。",
  },
  {
    name: "scroll-area",
    title: "Scroll Area",
    description:
      "Native scroll container layered with thin scrollbars that fade out, with per-edge fade hints for remaining content, while keyboard and scroll snapping keep working.",
    descriptionZh:
      "原生滚动容器，叠加会淡出的细滚动条，每条边按剩余内容渐隐提示，键盘与滚动吸附照常工作。",
    type: "registry:ui",
    category: "展开",
    dependencies: [],
    registryDependencies: [],
    files: ui("scroll-area"),
    whenToUse:
      "Lists, sidebars, code, or long forms that need bounded scrolling while keeping scrollbars light. Do not wrap content that fits at once; let the browser handle entire-page scrolling.",
    whenToUseZh:
      "列表、侧栏、代码或长表单等需要限高滚动、又要保持滚动条轻量的区域。内容能一次放下时不必包裹；整页滚动交给浏览器即可。",
  },
  {
    name: "dialog",
    title: "Dialog",
    description:
      "Focused modal dialog where scrim and panel soften in and title and description cross-fade in place on change, suited to interrupting decisions and short forms.",
    descriptionZh:
      "聚焦的模态对话框，遮罩与面板柔入，标题与说明在切换时原地交叉淡入，适合必须打断的决策与短表单。",
    type: "registry:ui",
    status: "stable",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("dialog"),
    whenToUse:
      "Short decisions and short forms that must interrupt the current flow, such as confirm, rename, or invite. Use `drawer` for long forms or when page context must be preserved; use `bottom-sheet` for mobile-first secondary tasks; use `popover` for lightweight non-modal content.",
    whenToUseZh:
      "确认、重命名、邀请等需要打断当前流程的短决策与短表单。长篇表单或需要保留页面上下文时改用 drawer；移动优先的次要任务用 bottom-sheet；轻量非模态内容用 popover。",
  },
  {
    name: "drawer",
    title: "Drawer",
    description:
      "Side panel sliding from any edge, whose title bar doubles as a drag handle, closing past one third or with a quick fling while the scrim fades with position.",
    descriptionZh:
      "从任一边缘滑出的侧面板，标题栏兼作拖拽把手，越过三分之一或快速甩动即关闭，遮罩随位置淡变。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("drawer"),
    whenToUse:
      "Long forms or side panels that must preserve page context, such as filters, settings, or record details. Use `dialog` for short decisions; use `bottom-sheet` for mobile-first panels that need detents; use `popover` for small panels without a scrim.",
    whenToUseZh:
      "筛选、设置、记录详情等需要保留页面上下文的长表单或侧面板。短决策用 dialog；移动优先且需要停靠点的面板用 bottom-sheet；无需遮罩的小面板用 popover。",
  },
  {
    name: "bottom-sheet",
    title: "Bottom Sheet",
    description:
      "Mobile-first bottom panel that follows the finger between detent heights, settling or closing by velocity on release, with a grab handle usable by keyboard.",
    descriptionZh:
      "移动优先的底部面板，在多个停靠高度之间跟随手指移动，松手后按速度落位或关闭，抓取条支持键盘操作。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("bottom-sheet"),
    whenToUse:
      "Secondary tasks on phones such as details, filters, or share, peeking at a peek height before expanding near full screen. Use `dialog` for decisions that must interrupt at any size; use `drawer` for wide side panels; use `popover` for small content that should not dim the page.",
    whenToUseZh:
      "手机上的详情、筛选、分享等次要任务，先露出 peek 高度再展开到接近全屏。任何尺寸都需要打断的决策用 dialog；宽屏侧面板用 drawer；不应压暗页面的小内容用 popover。",
  },
  {
    name: "popover",
    title: "Popover",
    description:
      "Small floating panel anchored beside the trigger, opened by click and non-modal, pushed in from the trigger edge and flipping sides when space runs out.",
    descriptionZh:
      "锚定在触发元素旁的小型浮层，点击打开、非模态，面板从触发边轻推入场，空间不足时自动换边。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-popover"],
    registryDependencies: [],
    files: ui("popover"),
    whenToUse:
      "Non-modal panels with interactive content, such as share settings or lightweight filter forms. Use `tooltip` for short hover labels; use `hover-card` for read-only previews; use `dialog` for choices that must block the page, and `dropdown-menu` for command lists.",
    whenToUseZh:
      "分享设置、轻量筛选表单等包含交互内容的非模态面板。短悬停标签用 tooltip；只读预览用 hover-card；必须阻断页面的选择用 dialog，命令列表用 dropdown-menu。",
  },
  {
    name: "hover-card",
    title: "Hover Card",
    description:
      "Read-only preview card that appears on hover or keyboard focus, with the pointer able to move into the card to keep reading, previewing people, links, and references without leaving the page.",
    descriptionZh:
      "悬停或键盘聚焦后出现的只读预览卡，指针可移入卡片继续阅读，人物、链接与引用都可在不离开页面的情况下预览。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-popover", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("hover-card"),
    whenToUse:
      "Previews of mentions, avatars, author names, or links where clicks are still reserved for navigation. Use `tooltip` for plain text labels; use `popover` when content contains buttons or inputs; use `user-menu` for your own account entry.",
    whenToUseZh:
      "提及、头像、作者名或链接的预览，点击仍需保留用于导航。纯文本标签用 tooltip；内容含按钮或输入时用 popover；自己的账号入口用 user-menu。",
  },
  {
    name: "tooltip",
    title: "Tooltip",
    description:
      "One-line hint for icon buttons and truncated text that appears after a delay, then switches instantly between hints, with the bubble resizing elastically as the text changes.",
    descriptionZh:
      "图标按钮与截断文本的一行提示，首次延迟出现，之后在提示之间即时切换，文本变化时气泡弹性调整尺寸。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-tooltip", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tooltip"),
    whenToUse:
      "Short labels for toolbar icon buttons, or full text revealed on hover or focus. Use `popover` for content with links and controls; use `hover-card` for rich previews; information invisible on touch devices should not live only here.",
    whenToUseZh:
      "工具栏图标按钮的短标签，或悬停/聚焦时展开完整文本。含链接与控件的内容用 popover；丰富预览用 hover-card；触摸设备上看不到的信息不应只放在这里。",
  },
  {
    name: "share-access",
    title: "Share Access",
    description:
      "Share and permission panel: email chips and suggestions, in-place role switching, undoable removals, link access and copy link, with every change settling in place.",
    descriptionZh:
      "分享与权限面板：邮箱芯片与建议、就地切换角色、移除可撤销、链接访问与复制链接，所有变化都在原位落定。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("share-access"),
    whenToUse:
      "Share buttons on documents, boards, or projects that invite members and manage who can view or edit. Use `copy-button` when there is only one public link; use a dedicated page for whole-workspace invites that involve seats and plans.",
    whenToUseZh:
      "文档、看板或项目的分享按钮，用于邀请成员并管理谁可以查看或编辑。只有一条公开链接时用 copy-button；需要席位与套餐的整工作区邀请用独立页面。",
  },
  {
    name: "confirm-popover",
    title: "Confirm Popover",
    description:
      "Destructive button that grows in place into a confirmation card showing consequences, an optional confirm word input, confirmation progress, and success or failure feedback, then folds back into the button.",
    descriptionZh:
      "破坏性按钮就地长成确认卡片，展示后果、可选的输入确认词、确认进度与成功或失败反馈，随后折回按钮。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("confirm-popover"),
    whenToUse:
      "Operations in a danger zone such as delete, transfer ownership, or revoke member that need one line of consequence without losing row context. Use undo toasts for reversible removal; use `confirm-morph` for one-word toolbar confirmation; use `dialog` for multi-step decisions.",
    whenToUseZh:
      "危险区里的删除、转移所有权、撤销成员等需要一句后果说明又不能丢掉行上下文的操作。可撤销的移除用撤销提示；工具栏的一词确认用 confirm-morph；多步决策用 dialog。",
  },
  {
    name: "alert",
    title: "Alert",
    description:
      "Persistent notice inside a page or form: status icon, title, and description, with the icon morphing, copy swapping, and height adapting elastically when the tone changes, folding away on dismiss.",
    descriptionZh:
      "页面或表单里的持久提示：状态图标、标题与说明，切换语气时图标形变、文案更替且高度弹性适配，关闭时折叠收起。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("alert"),
    whenToUse:
      "Notices that must stay in the content flow, such as cards about to expire, form-level errors, or dismissible site notices. Use `toast` to report a one-off action result; use the empty state when there is no content to show; use `dialog` when the user must answer before continuing.",
    whenToUseZh:
      "需要一直留在内容流里的提示，例如即将到期的卡片、表单级错误或可关闭的站点通知。只汇报一次动作结果时用 toast；没有内容可展示时用空状态；必须先作答才能继续时用 dialog。",
  },
  {
    name: "toast",
    title: "Toast",
    description:
      "Single swipeable confirmation toast that draws a check on entry and morphs in place as content changes, with auto-dismiss and horizontal fling to close.",
    descriptionZh:
      "单条可滑走的确认提示：入场时绘制勾选、内容变化时原地形变，支持自动消失与横向甩出关闭。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toast"),
    whenToUse:
      "Single success confirmation controlled by local state, such as save, copy, or sync complete. Use `toast-stack` for an app-level notification queue; use `alert` for in-page notices that must persist; placement is left to the caller.",
    whenToUseZh:
      "由本地状态控制的单条成功确认，例如保存、复制或同步完成。应用级的通知队列用 toast-stack；需要长期停留的页内提示用 alert；放置位置由调用方决定。",
  },
  {
    name: "toast-stack",
    title: "Toast Stack",
    description:
      "App-level notification queue: notifications rise from the bottom, older ones fold into a staircase and expand on hover or focus, with types, actions, in-place updates, and swipe-to-dismiss.",
    descriptionZh:
      "应用级通知队列：通知从底边升起、旧通知收拢成阶梯、悬停或聚焦时展开，支持类型、操作、原地更新与滑走关闭。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toast-stack"),
    whenToUse:
      "App-level notifications such as async results, errors, and undo, or a loading toast that turns success/failure in place. Use `toast` for a single local confirmation; use `alert` for in-page notices that must persist; use a notification center when history must be reviewable.",
    whenToUseZh:
      "异步结果、错误与撤销等应用级通知，或 loading 提示完成后原地变成成功/失败。单条本地确认用 toast；需要长期停留的页内提示用 alert；需要可回看历史时用通知中心。",
  },
  {
    name: "announcement-bar",
    title: "Announcement Bar",
    description:
      "Slim announcement bar at the top of the site with rotating messages, a pause ring, action links, and a live countdown, folding on dismiss and remembered locally.",
    descriptionZh:
      "站点顶部的细条公告：多条消息轮播、暂停环、行动链接与实时倒计时，关闭时折叠并可在本地记住。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("announcement-bar"),
    whenToUse:
      "Site-level promotions, releases, or maintenance notices placed above the header. Use `alert` for notices tied to a block or form; use `toast` to report a just-completed action; use `cookie-consent` when consent is needed.",
    whenToUseZh:
      "站点级促销、发布或维护通知，置于页头之上。只与某个区块或表单相关的提示用 alert；汇报刚刚完成的动作用 toast；需要征求同意时用 cookie-consent。",
  },
  {
    name: "cookie-consent",
    title: "Cookie Consent",
    description:
      "Consent bar that can grow into a preferences panel and fold back into a small reopen button: per-category toggles, remembered choices, controlled mode, and re-asking when the version expires.",
    descriptionZh:
      "同意条可以长成偏好面板，再折叠成小型重开按钮：按类别开关、记住选择、支持受控与版本失效重问。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/button", "@uiora/switch"],
    files: ui("cookie-consent"),
    whenToUse:
      "First-time cookie and tracking consent on marketing sites or apps that needs per-category choices and can be reopened later. Use `announcement-bar` for site-wide notices without choices; use `toast` for one-off auto-dismissing hints; use `dialog` when the page must be blocked until a decision.",
    whenToUseZh:
      "营销站或应用首次征求 cookie 与追踪同意，且需要按类别选择、日后可重新打开。无需选择的全站通告用 announcement-bar；一次性自动消失的提示用 toast；必须阻断页面直至决定时用 dialog。",
  },
  {
    name: "undo-toast",
    title: "Undo Toast",
    description:
      "Reversible archive and delete: the row collapses in place while rows below fill in, a countdown toast batches consecutive operations, and Undo or a shortcut puts every row back.",
    descriptionZh:
      "可撤销的归档与删除：行在原位收起让下方补位，倒计时提示合并连续操作，Undo 或快捷键把每一行放回原处。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("undo-toast"),
    whenToUse:
      "Reversible archive and delete in inbox, notification, task, or file lists, and batch cleanup that summarizes multiple row operations at once. Explain consequences with `confirm-popover` first for irreversible destructive actions; use `toast-stack` for general notifications unrelated to deletion.",
    whenToUseZh:
      "收件箱、通知、任务或文件列表里可逆的归档与删除，以及需要一次摘要多行操作的批量整理。不可逆的破坏性操作先用 confirm-popover 说明后果；与删除无关的通用通知用 toast-stack。",
  },
  {
    name: "progress",
    title: "Progress",
    description:
      "Labeled linear progress bar with a count: the fill advances on a spring, turns green and draws a check on completion, and the count width is reserved to avoid jumping.",
    descriptionZh:
      "带标签与计数的线性进度条：填充在弹簧上推进，完成时变绿并画出勾，计数宽度预留以免跳动。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("progress"),
    whenToUse:
      "Task progress with a known total that must show the used percentage, such as upload, import, or install. Use `skeleton` for waits of unknown duration; use `stepper` for step-by-step flows; use `usage-meter` for quota usage.",
    whenToUseZh:
      "上传、导入、安装这类有明确总量、需要展示已用百分比的任务进度。未知总时长的等待用 skeleton；分步流程用 stepper；配额占用用 usage-meter。",
  },
  {
    name: "skeleton",
    title: "Skeleton",
    description:
      "Placeholder skeleton before content loads: avatars and multiline text pulse in sequence and cross-fade out as real content arrives.",
    descriptionZh:
      "内容加载前的占位骨架：头像与多行文本逐拍脉冲，进入真实内容时交叉淡出。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("skeleton"),
    whenToUse:
      "Placeholders while a list or detail of known shape is being fetched. Use `progress` for loading with a definite percentage; use `toast` for brief action feedback; use the empty state to explain a confirmed empty state.",
    whenToUseZh:
      "已知内容形状、正在拉取列表或详情时的占位。有明确百分比的加载用 progress；操作结果的短暂反馈用 toast；已经确定无需提示的空态用空状态说明。",
  },
  {
    name: "stepper",
    title: "Stepper",
    description:
      "Multi-step flow indicator: the current step enlarges, completed steps check off, connector lines fill with progress, and horizontal, vertical, and jump-back modes are supported.",
    descriptionZh:
      "多步流程指示器：当前步放大、完成步打勾、连接线随进度填充，支持横向与纵向以及回跳。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("stepper"),
    whenToUse:
      "Sign-up, checkout, or wizard flows with a clear order that allow reviewing and jumping back to completed steps. Use `progress` to only show an overall percentage; use `accordion` for expandable sectioned content; use `tabs` for peer view switching.",
    whenToUseZh:
      "顺序明确的注册、结账或向导，且允许查看与回跳已完成步骤。只需展示整体百分比的用 progress；可展开阅读的分段内容用 accordion；对等视图切换用 tabs。",
  },
  {
    name: "countdown",
    title: "Countdown",
    description:
      "Countdown to a target moment: digits roll per place, a callback fires at zero, units can be trimmed, and a compact inline form is supported.",
    descriptionZh:
      "目标时刻倒计时：数字按位滚动、到点触发回调，可按单位裁剪并支持紧凑行内形态。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("countdown"),
    whenToUse:
      "Countdowns to a fixed moment before a release, sale, or event starts. Use `toc-progress` for rough estimates such as remaining reading time; use `progress` to show completion; use `skeleton` for loading waits.",
    whenToUseZh:
      "发布、开售或活动开始前的固定时刻倒计时。只需要剩余阅读时间等粗略估计时用 toc-progress；展示已完成度用 progress；加载等待用 skeleton。",
  },
  {
    name: "usage-meter",
    title: "Usage Meter",
    description:
      "Quota usage bar: segments stack by category, over-limit amounts show with hatching, hovering or focusing previews one category, and crossing a threshold switches to a warning state.",
    descriptionZh:
      "配额使用条：分段按类别堆叠、超出限额以斜纹提示，悬停或聚焦预览单类用量，达阈值切换警示状态。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("usage-meter"),
    whenToUse:
      "Usage displays such as storage, seats, or quota that sum several categories and are compared against a limit. Use `progress` for a single task; use an ordinary chart for uncapped category shares; plain descriptive text is enough for a single number.",
    whenToUseZh:
      "存储、席位或额度这类由多类消费合计、需要对照上限的用量展示。单一任务进度用 progress；无上限的分项占比用普通图表；纯数值用描述文本即可。",
  },
  {
    name: "onboarding-checklist",
    title: "Onboarding Checklist",
    description:
      "Onboarding checklist: the ring and count update with each check, completed items strike through and fold into a collapsible completed row, and the flow advances to the next step automatically.",
    descriptionZh:
      "新手引导清单：圆环与计数随每项勾选更新，完成项划掉后折入可再次展开的已完成行，并自动推进到下一步。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("onboarding-checklist"),
    whenToUse:
      "One-time setup of three to eight steps for a new account or workspace, with loose ordering between steps. Use `stepper` for strictly ordered form flows; use `progress` for overall tasks with percentages; use `toast` or `alert` for a single guidance hint.",
    whenToUseZh:
      "新账号或新工作区三到八步的一次性设置，步骤之间顺序宽松。顺序严格的表单流程用 stepper；带百分比的整体任务用 progress；单条引导提示用 toast 或 alert。",
  },
  {
    name: "avatar",
    title: "Avatar",
    description:
      "Avatar: hidden until the photo finishes downloading and fades in when ready, falls back to initials on failure or when no image is provided, and can mark online or offline status in the bottom-right corner.",
    descriptionZh:
      "头像：照片下载完成前保持隐藏并在就绪后淡入，失败或未提供图片时回退为首字母，右下角可标在线或离线状态。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("avatar"),
    whenToUse:
      "Showing the identity of one person or entity, with emphasis on the face rather than the name. Use `avatar-group` or `presence-stack` to show several people at once; use `avatar-upload` when actions such as loading or deleting are layered on the avatar; use `badge` for a text-only identity.",
    whenToUseZh:
      "展示单个人或实体的身份，重点在脸而不是名字。一次展示多人时用 avatar-group 或 presence-stack；头像上叠加载入、删除等操作时用 avatar-upload；纯文字身份直接用徽标。",
  },
  {
    name: "avatar-group",
    title: "Avatar Group",
    description:
      "Avatar group: members stack at 68% overlap, overflow folds into a +N count, and avatars lift slightly with their names on hover or focus.",
    descriptionZh:
      "头像组：按 68% 重叠叠放成员，超出上限折叠成 +N 计数，悬停或聚焦时头像轻轻抬升并浮出姓名。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/avatar"],
    files: ui("avatar-group"),
    whenToUse:
      "Showing a group of members in limited width, such as project collaborators or participants. Use `avatar` for a single identity; use `presence-stack` when members join, leave, or show typing in real time; use `multi-select` to select members one by one.",
    whenToUseZh:
      "在有限宽度里展示一组成员，例如项目协作者或参与者。只需要一个身份时用 avatar；成员会实时加入、离开或显示正在输入时用 presence-stack；需要逐个选择成员时用 multi-select。",
  },
  {
    name: "badge",
    title: "Badge",
    description:
      "Badge: springs open as text width changes, with icon and text cross-fading; supports neutral, accent, success, warning, and danger tones, outline, dot, and small sizes.",
    descriptionZh:
      "徽标：文本宽度变化时以弹簧展开，图标与文字交叉淡入；支持中性、强调、成功、警告与危险等色调、描边、圆点与小尺寸。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("badge"),
    whenToUse:
      "Adding short status, counts, or categories beside titles, list items, or avatars. Use `chip-group` when clicking filters; use `alert` or `toast` for full notifications; put online status directly on the avatar status dot instead of duplicating it as two signals.",
    whenToUseZh:
      "在标题、列表项或头像旁补充简短状态、计数或分类。需要点击筛选时用 chip-group；完整通知用 alert 或 toast；在线状态直接放在 avatar 的状态点上，不要重复成两个信号。",
  },
  {
    name: "kbd",
    title: "Kbd",
    description:
      "Shortcut key: maps modifiers to ⌘ or Ctrl by platform and can listen to global keys so keycaps sink on press and release; explicit keys can also be passed in.",
    descriptionZh:
      "快捷键：按平台把修饰键映射为 ⌘ 或 Ctrl，可监听全局按键让键帽随按下与松开沉降；也支持自行传入键位。",
    type: "registry:ui",
    category: "头像",
    dependencies: [],
    registryDependencies: [],
    files: ui("kbd"),
    whenToUse:
      "Showing one shortcut or a set of shortcuts, such as a command palette entry or a hint beside a button. Use `shortcut-recorder` when users record their own shortcuts; purely decorative hints need no key listener and can stay static.",
    whenToUseZh:
      "展示一个或一组快捷键，例如命令面板入口或按钮旁的提示。需要用户录入自己的快捷键时用 shortcut-recorder；纯装饰性提示不必监听按键，保持静态即可。",
  },
  {
    name: "presence-stack",
    title: "Presence Stack",
    description:
      "Presence stack: shows who is here in real time, with elastic transitions as avatars join and leave, a name label sliding out on hover, and a full roster on click marked online, away, or typing.",
    descriptionZh:
      "在场堆叠：实时展示当前在这里的人，头像加入与离开时有弹性过渡，悬停滑出一条姓名标签，点击展开完整名单并标注在线、空闲与正在输入。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion", "@radix-ui/react-popover"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("presence-stack"),
    whenToUse:
      "Collaborative surfaces that show who is here right now as the count and statuses change. Use `avatar-group` for a static member list; use `avatar` for a single identity; pass onPersonSelect when someone must be picked, treating the popover as a lightweight presence menu.",
    whenToUseZh:
      "协作界面里展示「谁现在在这里」，人数会增减、状态会变化。静态成员名单用 avatar-group；只需要一个身份时用 avatar；需要从中选择某人时接上 onPersonSelect，把弹层当作轻量的在场菜单。",
  },
  {
    name: "card",
    title: "Card",
    description:
      "Card: the image eases in slowly and status words roll letter by letter; a layer floats over the collapsed details, and the card itself morphs into a reading panel when expanded.",
    descriptionZh:
      "卡片：图片缓慢推近，状态词逐字滚动；在收起的详情上浮起一层，展开时卡片本身变形为阅读面板。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "@radix-ui/react-dialog", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("card"),
    whenToUse:
      "A set of side-by-side content thumbnails that open to reveal full details, such as articles, projects, or album items. Do not wrap content that is itself the page body into a card; use `metric-card` when only one metric readout is needed; use `empty-state` when the list is empty.",
    whenToUseZh:
      "一组并列的内容缩略，需要点开看完整详情，例如文章、项目或相册条目。内容本身就是页面主体时不要把它包成卡片；只需要一个指标读数时用 metric-card；列表为空时用 empty-state。",
  },
  {
    name: "metric-card",
    title: "Metric Card",
    description:
      "Metric card: digits roll place by place like an odometer, the delta rises from the direction the value moved, and the caption springs with width.",
    descriptionZh:
      "指标卡：数字像里程表一样逐位滚动，变化量从数值移动的方向升起，说明文字随宽度弹簧伸缩。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      ...ui("metric-card"),
      {
        path: "registry/uiora/metric-card/animated-counter.tsx",
        target: "components/uiora/metric-card/animated-counter.tsx",
        type: "registry:file",
      },
      {
        path: "registry/uiora/metric-card/animated-counter.module.css",
        target: "components/uiora/metric-card/animated-counter.module.css",
        type: "registry:file",
      },
    ],
    whenToUse:
      "A single key readout at the top of a dashboard whose value keeps updating. Use `metric-ticker` for a whole row of readouts that keep refreshing; use `empty-state` to explain when there is no data.",
    whenToUseZh:
      "仪表盘顶部的单个关键读数，数值会持续更新。一整排会不断刷新的读数用 metric-ticker；没有数据时用 empty-state 说明原因。",
  },
  {
    name: "empty-state",
    title: "Empty State",
    description:
      "Empty state: the icon settles and stays quiet, title and description rise from below as copy changes, and container height transitions on a spring.",
    descriptionZh:
      "空状态：图标落位后保持安静，标题与说明换文案时从下方升起，容器高度跟着弹簧过渡。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("empty-state"),
    whenToUse:
      "When a list, search result, or panel has no content, explain the reason in one line and offer the next action. Use `metric-card` when content exists but the metric is zero; use `skeleton` for the loading placeholder.",
    whenToUseZh:
      "列表、搜索结果或面板没有内容时，用一句话说明原因并给出下一步动作。内容存在但指标为零时用 metric-card；加载中骨架用 skeleton。",
  },
  {
    name: "metric-ticker",
    title: "Metric Ticker",
    description:
      "Metric ticker: a readout strip that drifts automatically, loops seamlessly or scrolls horizontally when it does not fit, and reveals a sparkline with high and low values on hover, focus, or click.",
    descriptionZh:
      "指标带：一条会自动漂移的读数条，放不下时无缝循环或横向滚动；悬停、聚焦或点开时浮出折线与高低值。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("metric-ticker"),
    whenToUse:
      "Multiple live readouts across the top of a screen that do not all fit, such as latency, throughput, and error rate. Use `metric-card` for one or two fixed readouts; use an ordinary text list when readouts do not need continuous updates.",
    whenToUseZh:
      "一屏顶部的多条实时读数，宽度不够全部铺开，例如延迟、吞吐与错误率。只有一两个读数且位置固定时用 metric-card；读数不需要持续更新时用普通的文本列表。",
  },
  {
    name: "chart-primitives",
    title: "Chart primitives",
    description:
      "Internal building blocks for charts: scales, paths, stacking, density estimation, treemap layout, tooltips, and rolling numbers. Installed automatically with every chart.",
    descriptionZh:
      "图表的内部构件：刻度、路径、堆叠、密度估计、树图布局、提示气泡与滚动数字。随每个图表组件自动安装。",
    type: "registry:lib",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: [
      {
        path: "registry/uiora/chart-primitives/chart-primitives.tsx",
        target: "components/uiora/chart-primitives/chart-primitives.tsx",
        type: "registry:lib",
      },
      {
        path: "registry/uiora/chart-primitives/chart-primitives.module.css",
        target: "components/uiora/chart-primitives/chart-primitives.module.css",
        type: "registry:file",
      },
    ],
  },
  {
    name: "line-chart",
    title: "Line Chart",
    description:
      "Line chart: smooth or straight series with an optional area fill, a synced readout column, a draggable crosshair, keyboard stepping, and a legend that toggles series.",
    descriptionZh:
      "折线图：平滑或直线序列，可选的面积填充，右侧同步读数栏，可拖动的十字线，键盘逐点浏览，图例可切换序列显隐。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("line-chart"),
    whenToUse:
      "Comparing one to four series over ordered time, where the shape of change matters more than individual values. Use `bar-chart` for discrete period totals; use `sparkline` when there is no room for axes or labels.",
    whenToUseZh:
      "按时间比较一到四个序列，关注变化趋势而非单点数值。按周期汇总用 bar-chart；没有轴与标签空间时用 sparkline。",
  },
  {
    name: "bar-chart",
    title: "Bar Chart",
    description:
      "Bar chart: rounded columns with an average reference line, a headline total that swaps to the hovered column, keyboard traversal, and a hidden data table.",
    descriptionZh:
      "柱状图：圆角柱体配均值参考线，头条合计会切换为当前柱的读数，支持键盘遍历，并附带隐藏数据表。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("bar-chart"),
    whenToUse:
      "Period totals where each bucket is a whole unit, such as daily active minutes. Use `line-chart` for continuous change across many points; use `split-bar` for the composition of a single total.",
    whenToUseZh:
      "每个分桶都是完整单位的周期汇总，例如每日活跃分钟数。连续变化用 line-chart；单个总量的构成用 split-bar。",
  },
  {
    name: "sparkline",
    title: "Sparkline",
    description:
      "Sparkline: a compact trend line with an optional soft area, an end dot, and pointer plus keyboard readout of individual points.",
    descriptionZh:
      "迷你趋势线：紧凑的折线，可选的淡面积与末点，支持指针拖动与键盘逐点读数。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("sparkline"),
    whenToUse:
      "A small trend beside a KPI value inside a card, table row, or toolbar. Use `line-chart` when axes, multiple series, or reading across time are needed.",
    whenToUseZh:
      "卡片、表格行或工具栏中 KPI 数值旁的小趋势。需要坐标轴、多序列或跨时间读数时用 line-chart。",
  },
  {
    name: "donut-chart",
    title: "Donut Chart",
    description:
      "Donut chart: a ring split into up to six segments plus Other, with a hover preview, a center share readout, and a legend that can toggle or pin segments.",
    descriptionZh:
      "环形图：最多六个分段加“其他”，悬停预览，中心显示份额读数，图例可切换显隐或固定分段。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("donut-chart"),
    whenToUse:
      "The composition of a total across a handful of categories. Use `waffle-chart` when countable units matter more than proportion; use `split-bar` when the total should read as one horizontal strip.",
    whenToUseZh:
      "少量分类构成一个总量的比例。关注可数的单位时用 waffle-chart；希望总量读起来是一条横条时用 split-bar。",
  },
  {
    name: "streamgraph",
    title: "Streamgraph",
    description:
      "Streamgraph: layered flowing bands with direct labels, a centered stack offset, and a legend that isolates a series.",
    descriptionZh:
      "流图：分层的流动色带，层内直接标签，堆叠居中，图例可隔离单个序列。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("streamgraph"),
    whenToUse:
      "How several categories rise and fall together across many periods, where the overall silhouette matters. Use `line-chart` when exact values at each date need to be compared.",
    whenToUseZh:
      "多个分类在较长时间里共同起伏，整体轮廓比单点数值更重要。需要逐日比较精确值用 line-chart。",
  },
  {
    name: "brush-chart",
    title: "Brush Chart",
    description:
      "Brush chart: a line over time with an overview strip whose window pans and resizes, annotated events, a mean line for wide windows, and full keyboard control.",
    descriptionZh:
      "区间刷选图：时间折线配概览条，窗口可平移与缩放，支持事件注释，宽区间显示均值线，并提供完整键盘操作。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("brush-chart"),
    whenToUse:
      "Exploring a long series where people need to zoom into a window and read the selected dates. Use `line-chart` when the whole range fits and no window selection is needed.",
    whenToUseZh:
      "探索长时间序列，需要缩放到某个窗口并读日期范围。整段能放下、不需要选窗时用 line-chart。",
  },
  {
    name: "waffle-chart",
    title: "Waffle Chart",
    description:
      "Waffle chart: a square grid where each cell is an equal share of the total, with a category legend, keyboard traversal, and a hovered share readout.",
    descriptionZh:
      "华夫图：方格网格中每格代表总量的等份，配分类图例、键盘遍历与悬停份额读数。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("waffle-chart"),
    whenToUse:
      "Part-to-whole with countable units, such as a ten by ten grid of one hundred. Use `donut-chart` for proportional composition with fewer categories.",
    whenToUseZh:
      "以可数单位表达部分与整体，例如 10×10 的百分格。分类更少、只看比例时用 donut-chart。",
  },
  {
    name: "slope-chart",
    title: "Slope Chart",
    description:
      "Slope chart: two columns of values joined by lines that show direction and rank change between two points in time.",
    descriptionZh:
      "斜率图：两列数值由斜线相连，展示两个时间点之间的方向与名次变化。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("slope-chart"),
    whenToUse:
      "Comparing the same set of items between two moments, especially who overtook whom. Use `bar-chart` when each moment is read on its own.",
    whenToUseZh:
      "比较同一组项目在两个时点的变化，尤其是谁反超了谁。每个时点独立阅读时用 bar-chart。",
  },
  {
    name: "gauge",
    title: "Gauge",
    description:
      "Gauge: a 270 degree arc that fills to the current value, with threshold bands, a rolling center percentage, and a range label.",
    descriptionZh:
      "仪表盘：270° 圆弧填充到当前值，带阈值色带、中心滚动百分比与区间标签。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("gauge"),
    whenToUse:
      "A single bounded reading against a known maximum, such as disk usage or a health score. Use `progress` for task completion; use `metric-card` when no range is defined.",
    whenToUseZh:
      "单个有界读数与已知上限比较，例如磁盘占用或健康分。任务进度用 progress；没有区间定义时用 metric-card。",
  },
  {
    name: "activity-heatmap",
    title: "Activity Heatmap",
    description:
      "Activity heatmap: a year of daily activity as a weekday grid, with month labels, an intensity legend, hover details, and date selection.",
    descriptionZh:
      "活动热力图：以星期网格呈现全年每日活动，带月份标签、强度图例、悬停详情与日期选择。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("activity-heatmap"),
    whenToUse:
      "Daily contribution or activity across a long range, where streaks and gaps are the story. Use `bar-chart` when a short period needs exact values.",
    whenToUseZh:
      "较长时间里的每日贡献或活动，连续记录与空档本身就是信息。短周期需要精确数值时用 bar-chart。",
  },
  {
    name: "animated-counter",
    title: "Animated Counter",
    description:
      "Animated counter: a number whose digits roll column by column when the value changes, optionally starting when it scrolls into view.",
    descriptionZh:
      "动态计数器：数值变化时逐位滚动，可选在进入视口时开始滚动。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("animated-counter"),
    whenToUse:
      "A single headline figure that updates in place, such as a fund total or a live count. Use `metric-ticker` for several readouts in a strip.",
    whenToUseZh:
      "原地更新的单个头条数字，例如筹款总额或实时计数。一条包含多个读数时用 metric-ticker。",
  },
  {
    name: "ridgeline",
    title: "Ridgeline",
    description:
      "Ridgeline: overlapping density curves, one per category, that lift on hover with a median marker and a shared value axis.",
    descriptionZh:
      "山脊图：每个分类一条重叠的密度曲线，悬停时抬起并显示中位数标记，共用一条数值轴。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("ridgeline"),
    whenToUse:
      "Comparing the distribution of many categories at once, such as latency by region. Use `bar-chart` when only the average or total matters.",
    whenToUseZh:
      "一次性比较多个分类的分布，例如各地区延迟。只关心均值或总量时用 bar-chart。",
  },
  {
    name: "treemap",
    title: "Treemap",
    description:
      "Treemap: nested rectangles sized by value, with a breadcrumb, drill-down by click or keyboard, and an optional color metric.",
    descriptionZh:
      "树图：按数值缩放的嵌套矩形，带面包屑，点击或键盘下钻，可选着色指标。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("treemap"),
    whenToUse:
      "Hierarchical composition where area should track value across many items. Use `donut-chart` for a flat handful of categories.",
    whenToUseZh:
      "层级构成，面积需要对应众多项目的数值。扁平且分类很少时用 donut-chart。",
  },
  {
    name: "beeswarm",
    title: "Beeswarm",
    description:
      "Beeswarm plot: every item becomes a packed dot that flows to a new position when the metric or grouping changes, with brush selection, category visibility, keyboard traversal, and a hidden data table.",
    descriptionZh:
      "蜂群图：每个项目是一枚无重叠的圆点，切换指标或分组时流向下一个位置；支持刷选、分类显隐、键盘遍历与隐藏数据表。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("beeswarm"),
    whenToUse:
      "Seeing every observation in a distribution rather than only its summary, especially when categories and density both matter. Use `ridgeline` for many smooth distributions; use `bar-chart` when only totals matter.",
    whenToUseZh:
      "需要看到分布里的每一个观察值，而不只是汇总，尤其是分类与密度都重要时。多条平滑分布用 ridgeline；只关心总量时用 bar-chart。",
  },
  {
    name: "chord-diagram",
    title: "Chord Diagram",
    description:
      "Chord diagram: directed flows between groups as ribbons around a ring, with hover isolation, keyboard group selection, value tooltips, and a readable legend.",
    descriptionZh:
      "弦图：组与组之间的有向流量以环绕圆环的带状连廊呈现，悬停隔离关系，键盘选择分组，显示数值提示与可读图例。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("chord-diagram"),
    whenToUse:
      "Pairwise exchange between a small set of groups, such as handoffs or trade, where both directions of each relationship matter. Use `sankey-flow` when movement has ordered stages; use `donut-chart` for plain composition.",
    whenToUseZh:
      "少量分组之间的两两交换，例如交接或贸易，并且每个关系的两个方向都重要。流动有明确先后阶段时用 sankey-flow；普通构成用 donut-chart。",
  },
  {
    name: "funnel-chart",
    title: "Funnel Chart",
    description:
      "Funnel chart: a tapered conversion path with step-to-step drop-off, a segment split that morphs the bands, flow connectors, keyboard inspection, and a compact total view.",
    descriptionZh:
      "漏斗图：逐步收窄的转化路径，显示相邻步骤流失，分段切换时色带形变，流动连接线，键盘查看与紧凑总量视图。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("funnel-chart"),
    whenToUse:
      "A fixed sequence where people or items can drop out between steps, such as checkout or onboarding. Use `sankey-flow` when paths branch and merge; use `bar-chart` when each stage is independent.",
    whenToUseZh:
      "固定顺序、步骤之间可能流失的流程，例如结账或引导。路径会分叉与合流时用 sankey-flow；各阶段彼此独立时用 bar-chart。",
  },
  {
    name: "race-bar-chart",
    title: "Race Bar Chart",
    description:
      "Race bar chart: a ranking that changes over time, with bars overtaking on springs, rolling values, direct labels, play and scrub controls, and keyboard frame stepping.",
    descriptionZh:
      "竞速条形图：随时间变化的排名，条形以弹簧相互超越，数值滚动，直接标签，播放与拖动时间轴，键盘逐帧查看。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("race-bar-chart"),
    whenToUse:
      "Rank order changes across several periods and the overtakes are the story. Use `slope-chart` for exactly two moments; use `bar-chart` when order does not change.",
    whenToUseZh:
      "多个周期里名次不断变化，并且超越过程本身就是重点。只看两个时点用 slope-chart；顺序不变时用 bar-chart。",
  },
  {
    name: "radar-chart",
    title: "Radar Chart",
    description:
      "Radar chart: two or three profiles on one shared web, with morphing shapes, an optional sweep, axis-by-axis keyboard reading, legend toggles, and a hidden comparison table.",
    descriptionZh:
      "雷达图：两到三个画像共享一张多维网，切换时形状形变，可选扫描线，逐轴键盘读数，图例开关与隐藏对比表。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("radar-chart"),
    whenToUse:
      "Comparing a few profiles across the same four to eight normalized dimensions, such as cities or plans. Use `bar-chart` when comparing exact values on one dimension; avoid radar when axes cannot share a meaningful scale.",
    whenToUseZh:
      "在相同的四到八个归一化维度上比较少量画像，例如城市或套餐。单个维度比较精确值时用 bar-chart；各轴无法共享有意义尺度时不要用雷达图。",
  },
  {
    name: "realtime-stream",
    title: "Realtime Stream",
    description:
      "Realtime stream: a live line that rolls with incoming readings, pauses for inspection, marks anomalies, keeps a fixed time window, and supports keyboard point reading.",
    descriptionZh:
      "实时流：随新读数持续滚动的实时折线，悬停或聚焦时暂停检查，标记异常，保持固定时间窗口，并支持键盘逐点读数。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("realtime-stream"),
    whenToUse:
      "A metric that arrives continuously and is read at a glance, such as latency or throughput. Use `line-chart` for historical data that does not stream; use `sparkline` when no axes or pause controls are needed.",
    whenToUseZh:
      "持续到达、只需要一眼读取的指标，例如延迟或吞吐。历史且非流式的数据用 line-chart；不需要坐标轴与暂停控件时用 sparkline。",
  },
  {
    name: "sankey-flow",
    title: "Sankey Flow",
    description:
      "Sankey flow: staged movement as weighted ribbons, with node and link isolation, drifting particles, value readouts, direction-aware layout, and full keyboard navigation.",
    descriptionZh:
      "桑基图：以带权重的带状连廊呈现阶段流动，节点与连线可隔离，粒子漂移，显示数值读数，按方向布局，并提供完整键盘导航。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("sankey-flow"),
    whenToUse:
      "Movement through ordered stages that can branch and merge, such as a signup journey or budget flow. Use `funnel-chart` for a single narrowing path; use `chord-diagram` for bidirectional relationships without stages.",
    whenToUseZh:
      "经过有序阶段且会分叉、合流的流动，例如注册旅程或预算流向。单一收窄路径用 funnel-chart；没有阶段的双向关系用 chord-diagram。",
  },
  {
    name: "sunburst",
    title: "Sunburst",
    description:
      "Sunburst: a hierarchy in concentric rings, with click or keyboard drill-down, arcs that swing to center the selected branch, breadcrumbs, and an accessible hierarchy table.",
    descriptionZh:
      "旭日图：以同心圆环呈现层级，点击或键盘下钻，选中分支时弧段旋转到中心，带面包屑与可访问的层级数据表。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
    files: ui("sunburst"),
    whenToUse:
      "Exploring two or more levels of a hierarchy by share, such as cloud spend by service and account. Use `treemap` when rectangle area is easier to compare; use `donut-chart` for a flat set of categories.",
    whenToUseZh:
      "按份额探索两层以上的层级，例如按服务与账户查看云支出。矩形面积更易比较时用 treemap；扁平分类用 donut-chart。",
  },
  {
    name: "split-bar",
    title: "Split Bar",
    description:
      "Split bar: one full-width strip divided by segment, with hover expansion, inline or guided labels, a crossfading readout, and a legend that can switch segments off.",
    descriptionZh:
      "分段条：一条全宽横条按分段划分，悬停扩张，内嵌或引导标签，读数交叉淡入，图例可关闭分段。",
    type: "registry:ui",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/chart-primitives"],
    files: ui("split-bar"),
    whenToUse:
      "The composition of one total where segments must stay comparable at a glance, such as a budget split. Use `donut-chart` when shape matters more than width.",
    whenToUseZh:
      "一个总量中各分段需要一眼可比，例如预算分配。更看重形状而非宽度时用 donut-chart。",
  },
  {
    name: "sortable-data-table",
    title: "Sortable Data Table",
    description:
      "Sortable table: header clicks sort with an arrow that rolls, rows glide to their new order, the count strip scrolls as selection changes, and rows fold into two lines on narrow screens.",
    descriptionZh:
      "可排序表格：点击表头排序，箭头滚动；行平滑滑到新顺序，选择数变化时计数条滚动；窄屏下每行折成两行。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("sortable-data-table"),
    whenToUse:
      "Comparing records across a few columns, with sorting and optional multi-select, up to a few hundred rows. Use `tree-table` when rows nest into a hierarchy; pair a plain table with `pagination` when the set is too large for one screen.",
    whenToUseZh:
      "在少量列之间比较记录，需要排序与可选的多选，行数在几百以内。行有层级嵌套时用 tree-table；数据量一屏放不下时配合 pagination 使用普通表格。",
  },
  {
    name: "data-grid",
    title: "Data Grid",
    description:
      "Spreadsheet-style data grid with custom cell rendering, range selection, inline editing, fill handle, undo and redo, sorting, filtering, grouping, pinned columns, server blocks, and CSV or XLSX export.",
    descriptionZh:
      "电子表格式数据网格：支持自定义单元格、区域选择、就地编辑、填充柄、撤销重做、排序、筛选、分组、固定列、服务端分块加载与 CSV/XLSX 导出。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "registry/uiora/data-grid/data-grid.tsx",
        target: "components/uiora/data-grid/data-grid.tsx",
        type: "registry:ui",
      },
      {
        path: "registry/uiora/data-grid/data-grid.module.css",
        target: "components/uiora/data-grid/data-grid.module.css",
        type: "registry:file",
      },
      {
        path: "registry/uiora/data-grid/data-grid-model.ts",
        target: "components/uiora/data-grid/data-grid-model.ts",
        type: "registry:file",
      },
      {
        path: "registry/uiora/data-grid/data-grid-xlsx.ts",
        target: "components/uiora/data-grid/data-grid-xlsx.ts",
        type: "registry:file",
      },
    ],
    whenToUse:
      "Editing and comparing dense tabular data with spreadsheet behaviors such as range selection, fill, paste, and export. Use `sortable-data-table` for read-mostly records; use `tree-table` when rows form a hierarchy.",
    whenToUseZh:
      "需要编辑和比较密集表格数据，并且要用区域选择、填充、粘贴与导出等电子表格行为时使用。以阅读为主的记录用 sortable-data-table；行有层级时用 tree-table。",
  },
  {
    name: "tree-table",
    title: "Tree Table",
    description:
      "Tree table: expandable rows with per-level sorting, tri-state selection that cascades to children, lazy child loading with a retry row, a sticky header, and column priorities for narrow screens.",
    descriptionZh:
      "树形表格：可展开的行按层级排序，三态选择向下级联，子级懒加载失败可重试，表头固定，窄屏按优先级隐藏列。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react", "@radix-ui/react-checkbox"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx", "@uiora/checkbox"],
    files: ui("tree-table"),
    whenToUse:
      "Records that nest into a hierarchy and still need columns, such as folders with size and owner. Use `tree-view` when only names and nesting matter; use `sortable-data-table` when the list is flat.",
    whenToUseZh:
      "既有层级嵌套又需要列信息的记录，例如带大小与负责人的文件夹。只关心名称与层级时用 tree-view；列表是平面结构时用 sortable-data-table。",
  },
  {
    name: "tree-view",
    title: "Tree View",
    description:
      "Tree view: an expandable file tree where children unfold with a short stagger, the selection highlight glides between rows, and arrow keys move focus through the hierarchy.",
    descriptionZh:
      "树形视图：可展开的文件树，子级带轻微交错展开，选中高亮在行间滑行，方向键在层级中移动焦点。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tree-view"),
    whenToUse:
      "Browsing nested content where only names matter, such as files, folders, or sections. Use `tree-table` when each row also needs columns; use `accordion` for one stack of sections rather than a hierarchy.",
    whenToUseZh:
      "浏览只关心名称的嵌套内容，例如文件、文件夹或章节。每行还需要列信息时用 tree-table；单层可堆叠的章节用 accordion。",
  },
  {
    name: "reorderable-list",
    title: "Reorderable List",
    description:
      "Reorderable list: drag the handle to move a row, the lifted row tilts with a shadow while others make space, position numbers roll, and arrow keys reorder without a pointer.",
    descriptionZh:
      "可排序列表：拖动把手移动行，抬起的行带阴影倾斜，其他行让位，位置数字滚动，方向键也能完成重排。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("reorderable-list"),
    whenToUse:
      "A short list whose order the user sets, such as playlist tracks, steps, or priorities. Use `sortable-data-table` when the order comes from a sortable column; use `stepper` when the sequence is fixed.",
    whenToUseZh:
      "顺序由用户决定的短列表，例如播放列表、步骤或优先级。顺序来自可排序列时用 sortable-data-table；顺序固定时用 stepper。",
  },
  {
    name: "filter-toolbar",
    title: "Filter Toolbar",
    description:
      "Filter toolbar: active filters as chips that spring in and out, a two-step menu that slides from field to value and flips when it would overflow, and a clear-all that appears only when filters exist.",
    descriptionZh:
      "筛选工具条：已选条件以 chip 弹簧进出，两步菜单从字段滑到取值，空间不足时翻转，清空按钮只在有筛选时出现。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("filter-toolbar"),
    whenToUse:
      "Narrowing a list by several fields at once, above a table or search result, with the active filters staying visible. Use `select` for one value; use `search-field` when a single keyword is enough.",
    whenToUseZh:
      "在表格或搜索结果上方按多个字段同时收窄列表，并让已选条件保持可见。只需要一个取值时用 select；一个关键词就够时用 search-field。",
  },
  {
    name: "code-block",
    title: "Code Block",
    description:
      "Code block: a filename header with language and copy, syntax coloring from theme tokens, long lines scrolling inside the block, and a spring that expands the block to full height.",
    descriptionZh:
      "代码块：头部显示文件名、语言与复制，主题 token 提供语法着色，长行在块内滚动，展开时高度以弹簧过渡。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/copy-button"],
    files: ui("code-block"),
    whenToUse:
      "Showing a short snippet that readers may copy or expand, in docs and settings. Use `rich-text-editor` when the content must be edited; use `json-viewer` when the payload is structured data.",
    whenToUseZh:
      "在文档与设置页展示可复制、可展开的短代码片段。需要编辑内容时用 rich-text-editor；内容是结构化数据时用 json-viewer。",
  },
  {
    name: "json-viewer",
    title: "JSON Viewer",
    description:
      "JSON viewer: collapsible branches colored by type, search that expands matching paths and steps through hits, paged loading, value or path copying, and a 400-row fallback that skips row animation.",
    descriptionZh:
      "JSON 查看器：按类型着色的可折叠分支，搜索会自动展开命中路径并逐条跳转，分页加载，可复制值或路径，超过 400 行时跳过行动画。",
    type: "registry:ui",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: [
      ...ui("json-viewer"),
      {
        path: "registry/uiora/lib/use-copy-feedback.ts",
        target: "components/uiora/lib/use-copy-feedback.ts",
        type: "registry:lib",
      },
    ],
    whenToUse:
      "Inspecting an API response or config object inside a panel, where users need to expand, search, and copy values. Use `code-block` for source code; use `tree-view` for content that is not JSON.",
    whenToUseZh:
      "在面板里查看接口响应或配置对象，需要展开、搜索与复制取值。源码用 code-block；非 JSON 的内容用 tree-view。",
  },
  {
    name: "timeline",
    title: "Timeline",
    description:
      "Activity feed grouped by day, newest first, with sticky date labels, inline expandable detail, avatars or icons, and relative plus absolute times.",
    descriptionZh:
      "按天分组、最新在上的活动流，日期标签吸附滚动区，详情原地展开，行内显示头像或图标、相对时间与完整时间。",
    type: "registry:ui",
    category: "活动",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("timeline"),
    whenToUse:
      "Showing who changed what over time on a project, ticket, or order, where the newest entry matters most. Use `comment-thread` when entries are replies people write to each other.",
    whenToUseZh:
      "展示项目、工单或订单上随时间发生的变更，最新一条最重要。条目是人与人之间的回复时用 comment-thread。",
  },
  {
    name: "comment-thread",
    title: "Comment Thread",
    description:
      "Nested comments with collapsible replies, reactions and rolling counts, in-place edit and delete, `@` mention suggestions, a composer, and a Resolve state that folds the thread into a chip.",
    descriptionZh:
      "嵌套评论：回复可折叠，表情反应计数滚动更新，就地编辑与删除，输入 `@` 出现人物候选，带 composer，Resolve 后整帖折叠为 chip。",
    type: "registry:ui",
    category: "活动",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("comment-thread"),
    whenToUse:
      "Discussion attached to a document, design, or issue, where threads are resolved rather than endless. Use `chat-thread` for realtime messaging; use `timeline` for system activity.",
    whenToUseZh:
      "附在文档、设计稿或 issue 上的讨论，需要把线程标记为已解决。实时聊天用 chat-thread；系统动态用 timeline。",
  },
  {
    name: "chat-thread",
    title: "Chat Thread",
    description:
      "Messaging thread with grouped messages, date separators, reactions, read receipts, typing indicator, image and file attachments, a jump-to-latest pill, and a composer that sends on Enter.",
    descriptionZh:
      "聊天线程：消息分组、日期分隔、表情反应、已读回执、正在输入、图片与文件附件、回到最新气泡，composer 按 Enter 发送。",
    type: "registry:ui",
    category: "活动",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("chat-thread"),
    whenToUse:
      "Realtime one-to-one or small-group conversation inside a product. Use `comment-thread` for threaded discussion on an object; use `timeline` for read-only activity.",
    whenToUseZh:
      "产品内的实时单聊或小群聊。对象上的可回复讨论用 comment-thread；只读动态用 timeline。",
  },
  {
    name: "image-compare",
    title: "Image Compare",
    description:
      "Two stacked media layers with a draggable divider, horizontal or vertical orientation, spring settling, edge resistance, and a focusable slider handle for the keyboard.",
    descriptionZh:
      "两层媒体叠放，分隔条可拖拽，支持水平与垂直方向，松手后弹簧落位、到边有橡皮筋，手柄可聚焦并用键盘控制。",
    type: "registry:ui",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("image-compare"),
    whenToUse:
      "Comparing a before and after pair such as a raw photo and its grade, or an old and new design. Use `carousel` to browse unrelated slides.",
    whenToUseZh:
      "比较前后成对的画面，例如原片与调色、旧版与新版设计。浏览互不相关的多张内容用 carousel。",
  },
  {
    name: "carousel",
    title: "Carousel",
    description:
      "Slide track where each child is a slide, with drag and flick, arrow keys, dots, optional autoplay that pauses on hover, focus, and drag, and a neighbour peeking in to hint at more.",
    descriptionZh:
      "子节点即 slide 的轨道，支持拖拽与甩动、方向键、圆点与箭头，可选自动播放在悬停、聚焦、拖动时暂停，邻页露出提示还有内容。",
    type: "registry:ui",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("carousel"),
    whenToUse:
      "Browsing a small set of images or products side by side inside a page. Use `card-stack` when the user must decide on each item; use `image-compare` for a paired before and after.",
    whenToUseZh:
      "在页面内横向浏览少量图片或商品。需要逐张做决定时用 card-stack；成对比较前后用 image-compare。",
  },
  {
    name: "card-stack",
    title: "Card Stack",
    description:
      "Card deck that decides one card at a time through drag and flick, arrow keys, or buttons, with swipe-out animation, undo, and a shallow peek of the cards behind.",
    descriptionZh:
      "一次决策一张的卡堆：拖拽甩出、方向键或按钮决策，带动画甩出与撤销，后层卡片露出浅浅边缘。",
    type: "registry:ui",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("card-stack"),
    whenToUse:
      "Sorting a queue of candidates such as shortlisting photos or triaging places, where each card needs a quick left or right call. Use `carousel` when the user only browses.",
    whenToUseZh:
      "筛选一批候选，例如挑选照片或初步筛选地点，每张只需要快速左或右的决定。只浏览时用 carousel。",
  },
  {
    name: "in-view-title",
    title: "In-view Title",
    description:
      "A section title that reveals itself once it scrolls into view, with word, line, blur, tracking, and wipe reveal styles.",
    descriptionZh:
      "滚动进入视口时自我揭示的区块标题，支持逐词、整行、模糊、字距与柔边擦除五种揭示样式。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("in-view-title"),
    whenToUse:
      "Section headings that animate once as they scroll into view. Use `text-reveal` for above-the-fold hero copy and `text-shimmer` for status lines.",
    whenToUseZh:
      "滚动进入视口时播放一次的区块标题。首屏大标题用 text-reveal，状态行用 text-shimmer。",
  },
  {
    name: "text-reveal",
    title: "Text Reveal",
    description:
      "Reveals a headline once on mount: each word rises out of its own clip and sharpens from a soft blur, in pure CSS on first paint.",
    descriptionZh:
      "挂载时逐词揭示标题：每个词从裁剪区升起并由柔模糊变清晰，纯 CSS 在首帧即开始。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: [],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("text-reveal"),
    whenToUse:
      "Above-the-fold hero headlines that animate on page load. For titles further down the page use `in-view-title`.",
    whenToUseZh: "首屏、随页面加载动画的标题。页面更下方的标题用 in-view-title。",
  },
  {
    name: "text-morph",
    title: "Text Morph",
    description:
      "Morphs one short label into the next in place: shared letters glide, new ones sharpen in, removed ones blur away, and the width springs to fit.",
    descriptionZh:
      "把一个短标签就地逐字符形变到下一个状态：共享字符滑动、新字符锐化进入、消失字符模糊退出，宽度弹簧跟随。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("text-morph"),
    whenToUse:
      "Short status labels that change a few letters at a time, such as Follow and Following, or a button label without the rest of the button; keep it to one line.",
    whenToUseZh:
      "几个字符变化的短状态标签，如 Follow 与 Following，或只需要标签形变的按钮；保持单行。",
  },
  {
    name: "text-shimmer",
    title: "Text Shimmer",
    description:
      "A calm light sweep across a short status line to show ongoing work, settling to solid when the work finishes.",
    descriptionZh: "在短状态行上扫过一道柔和光带表示进行中，结束时过渡为实色。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("text-shimmer"),
    whenToUse:
      "AI thinking or loading labels such as Generating summary. Use `skeleton` for content placeholders and `progress` for measurable progress.",
    whenToUseZh:
      "AI 思考或加载标签，如 Generating summary。内容占位用 skeleton，可度量进度用 progress。",
  },
  {
    name: "wave-text",
    title: "Wave Text",
    description:
      "Letters ride a springy travelling wave on hover or in view, with wave, bounce, and scatter variants.",
    descriptionZh:
      "悬停或进入视口时，字母沿着弹簧般的行进波起伏，提供 wave、bounce 与 scatter 三种形状。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("wave-text"),
    whenToUse:
      "Section titles, hero lines, and wordmarks that should feel alive on hover, plus celebration moments where `play()` fires after a success. Use `text-shimmer` for ongoing work; avoid it on body copy or long headings.",
    whenToUseZh:
      "悬停时应该显得有活力的区块标题、首屏标题与字标，以及成功后调用 play() 的庆祝时刻。进行中的工作用 text-shimmer；正文与长标题不要用。",
  },
  {
    name: "action-morph",
    preview: { strategy: "isolated" },
    title: "Action Morph",
    description:
      "Floating button that morphs into a quick-action menu, then an inline form, and back with a check.",
    descriptionZh:
      "悬浮按钮依次形变为快捷操作菜单、内联表单，并以勾选结束返回。",
    type: "registry:ui",
    status: "beta",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("action-morph"),
    whenToUse:
      "Quick capture of tasks, notes, or comments without leaving the page, with a few frequent create actions behind one persistent button. Use `feedback-morph` for a feedback form and `split-button` when the actions never need a form.",
    whenToUseZh:
      "不离开页面即可快速记录任务、笔记或评论，并把少量常用创建动作收在一个常驻按钮后。反馈表单用 feedback-morph；动作不需要表单时用 split-button。",
  },
  {
    name: "activity-rings",
    title: "Activity Rings",
    description:
      "Daily goals as concentric tick rings that sweep, count up, and trace a second lap past 100%.",
    descriptionZh:
      "每日目标以同心刻度环呈现，扫过、计数，并在超过 100% 后沿内缘再走一圈。",
    type: "registry:ui",
    status: "beta",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("activity-rings"),
    whenToUse:
      "Daily goals that fill up and can be exceeded, such as move, exercise, and stand, or habit dashboards with a week picker. Use `progress` or `gauge` for a single value and `activity-heatmap` for streaks across many weeks.",
    whenToUseZh:
      "会填满且可以超额完成的每日目标，如活动、锻炼与站立，或带周选择器的习惯面板。单个数值用 progress 或 gauge；跨多周的连续记录用 activity-heatmap。",
  },
  {
    name: "booking-pill",
    preview: { strategy: "isolated" },
    title: "Booking Pill",
    description:
      "One pill that reshapes through party size, date, time, and a booking ticket.",
    descriptionZh:
      "一个胶囊控件依次形变为人数、日期、时间与预订票据。",
    type: "registry:ui",
    status: "beta",
    category: "选择器",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("booking-pill"),
    whenToUse:
      "Venue or service pages where booking a table or slot is the one action people came for, especially mobile-first flows that walk through party size, date, time, and confirm in one surface. Use `date-reel` when the date is the only decision and a full calendar needs to show availability.",
    whenToUseZh:
      "场馆或服务页面中，预订桌位或时段是用户此行的主要动作，尤其是移动优先的单面流程：人数、日期、时间与确认都在同一个控件内完成。只需要选日期并查看整月可用性时用 date-reel。",
  },
  {
    name: "branch-graph",
    preview: { strategy: "isolated" },
    title: "Branch Graph",
    description:
      "Git commit graph with colored branch lanes, merging edges, rebase lifts, and a strategy picker that previews the resulting main.",
    descriptionZh:
      "Git 提交图：彩色分支车道、合并连线、rebase 抬升，以及预览 main 结果的策略选择器。",
    type: "registry:ui",
    status: "beta",
    category: "图表",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("branch-graph"),
    whenToUse:
      "A merge strategy picker in a code review or pull request screen, or a commit history panel in a developer tool with hover details and keyboard browsing. Use `timeline` for non-git event history and a plain diff for large file review.",
    whenToUseZh:
      "代码评审或拉取请求页中的合并策略选择器，或开发者工具里的提交历史面板，支持悬停详情与键盘浏览。非 Git 的事件历史用 timeline；大型文件评审用普通 diff。",
  },
  {
    name: "card-mirror-form",
    preview: { strategy: "isolated" },
    title: "Card Mirror Form",
    description:
      "Payment form that mirrors typing onto a realistic tilting card, flips for the security code, and wipes in each card brand.",
    descriptionZh:
      "支付表单：输入实时映射到可倾斜的拟真卡片，聚焦安全码时翻面，并按卡组织切换材质。",
    type: "registry:ui",
    status: "beta",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("card-mirror-form"),
    whenToUse:
      "A consumer checkout, subscription upgrade, or add-payment-method screen where a memorable, tactile card entry builds trust. Use hosted fields when PCI scope must stay off the page and `checkout-summary` for a full order review.",
    whenToUseZh:
      "消费级结账、订阅升级或添加支付方式页面，需要可记忆的触感式卡输入来建立信任。必须把 PCI 范围留在页面之外时用支付服务商的托管字段；完整订单复核对账用 checkout-summary。",
  },
  {
    name: "card-to-article",
    preview: { strategy: "isolated" },
    title: "Card to Article",
    description:
      "Story cards that open into full articles with one seamless morph and shrink back into their exact slot.",
    descriptionZh:
      "故事卡片以无缝形变展开为完整文章，关闭时缩回原来的位置。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("card-to-article"),
    whenToUse:
      "Blogs, journals, and changelogs where each entry has a strong image, or case study and portfolio grids. Use `expandable-card` for a small inline reveal and `lightbox-gallery` for photos without article copy.",
    whenToUseZh:
      "每条内容都有强图片的博客、日志与更新记录，或案例研究与作品集网格。小范围就地展开用 expandable-card；只有照片、没有文章正文时用 lightbox-gallery。",
  },
  {
    name: "celebrate-button",
    title: "Celebrate Button",
    description:
      "Button that bursts confetti from its own edges on success while the label morphs to done.",
    descriptionZh:
      "成功时从按钮自身边缘喷出彩纸，同时标签形变为完成状态的按钮。",
    type: "registry:ui",
    status: "beta",
    category: "按钮",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("celebrate-button"),
    whenToUse:
      "A meaningful success such as publishing, sending, or completing a run where a short celebration is earned. Use `action-swap` for routine state changes and `confirm-morph` when the action needs confirmation first.",
    whenToUseZh:
      "发布、发送或完成一次运行等值得短暂庆祝的重要成功。日常状态切换用 action-swap；动作需要先确认时用 confirm-morph。",
  },
  {
    name: "code-magic-move",
    preview: { strategy: "isolated" },
    title: "Code Magic Move",
    description:
      "Code block that glides unchanged tokens between versions, types in additions, and steps through changes.",
    descriptionZh:
      "代码块在不同版本间滑动未变化的 token、逐字输入新增内容，并可逐步浏览变更。",
    type: "registry:ui",
    status: "beta",
    category: "文本效果",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("code-magic-move"),
    whenToUse:
      "A docs page or landing section that teaches an API by building a snippet step by step, or a changelog that shows exactly what changed between versions. Use `code-block` for a single copyable snippet and a proper diff view for large files.",
    whenToUseZh:
      "通过逐步构建代码片段来教授 API 的文档或落地页，或精确展示版本差异的更新日志。单段可复制的代码用 code-block；大型文件用正式的 diff 视图。",
  },
  {
    name: "control-center",
    preview: { strategy: "isolated" },
    title: "Control Center",
    description:
      "Workspace quick settings with tiles that morph into detail, a duration dial, and rubber-banded meters.",
    descriptionZh:
      "工作区快捷设置：磁贴形变为详情、时长表盘与带橡皮筋回弹的滑杆。",
    type: "registry:ui",
    status: "beta",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("control-center"),
    whenToUse:
      "A compact workspace settings surface for focus modes, sound, display size, people, and channel toggles that should stay one tap away. Use `settings-page` for a full preferences page and `segmented-control` for a single choice.",
    whenToUseZh:
      "紧凑的工作区设置面板：专注模式、声音、显示大小、成员与频道开关都应一键可达。完整偏好设置页用 settings-page；单一选择用 segmented-control。",
  },
  {
    name: "cover-flow",
    preview: { strategy: "isolated" },
    title: "Cover Flow",
    description:
      "Depth rail of images you can throw, with soft grounded shadows, a quiet reflection, and keyboard browsing.",
    descriptionZh:
      "可甩动的景深图片轨道，带柔和落地阴影、安静倒影与键盘浏览。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("cover-flow"),
    whenToUse:
      "A visual collection such as albums, photos, or covers where a depth rail makes browsing feel physical. Use `carousel` for flat slides and `product-gallery` when thumbnails and variants matter more than depth.",
    whenToUseZh:
      "专辑、照片或封面等图片集合，用景深轨道让浏览更有实体感。平面轮播用 carousel；缩略图与款式比景深更重要时用 product-gallery。",
  },
  {
    name: "cursor-trail-draw",
    preview: { strategy: "isolated" },
    title: "Cursor Trail Draw",
    description:
      "Whiteboard where pressure-shaped ink snaps to clean shapes, a laser trail fades, and full keyboard drawing works.",
    descriptionZh:
      "白板：随压力成形的墨迹吸附为干净图形，激光笔留下渐隐轨迹，并支持完整键盘绘图。",
    type: "registry:ui",
    status: "beta",
    category: "手势",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("cursor-trail-draw"),
    whenToUse:
      "A design review, planning, or teaching tool where people sketch boxes, flows, and circles quickly and want them tidy, or a landing page that lets visitors try sketching. Use `signature-pad` for signatures and a full canvas editor when selection, text, layers, or zoom are needed.",
    whenToUseZh:
      "设计评审、规划或教学工具中，人们快速画方框、流程与圆圈并希望它们整洁，或让访客直接试用绘图的落地页。签名用 signature-pad；需要选择、文本、图层或缩放时用完整画布编辑器。",
  },
  {
    name: "data-flow",
    title: "Data Flow",
    description:
      "Data flow illustration with sources, a live processing core, destinations, and packets travelling along curved paths.",
    descriptionZh:
      "数据流示意图：源、带实时计数的处理核心、目的地，以及沿曲线路径传输的数据包。",
    type: "registry:ui",
    status: "beta",
    category: "图表",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("data-flow"),
    whenToUse:
      "An integration or pipeline overview where people should understand how sources feed a processor and where the results go. Use `sankey-flow` when quantities split and merge and `branch-graph` for commit history.",
    whenToUseZh:
      "需要说明数据源如何进入处理器、结果流向何处的集成或管道概览。数量分流与合并用 sankey-flow；提交历史用 branch-graph。",
  },
  {
    name: "date-reel",
    preview: { strategy: "isolated" },
    title: "Date Reel",
    description:
      "3D wheel date and time picker with momentum scrolling, snapping, curved perspective, presets, and full keyboard support.",
    descriptionZh:
      "3D 滚轮日期时间选择器：惯性滚动、吸附、弯曲透视、预设与完整键盘支持。",
    type: "registry:ui",
    status: "beta",
    category: "选择器",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("date-reel"),
    whenToUse:
      "Scheduling a send, reminder, or post where a phone-style wheel is familiar and faster than a calendar grid, and birthdays far from today. Use `date-picker` or `date-range-picker` when a whole month or a range must be visible, and `time-picker` for a compact field in a dense form.",
    whenToUseZh:
      "安排发送、提醒或发布时，手机式滚轮比日历网格更熟悉也更快速；也适合与今天相距很远的生日。需要看到整月或选择范围时用 date-picker 或 date-range-picker；密集表单中的紧凑时间字段用 time-picker。",
  },
  {
    name: "otp-input",
    preview: { strategy: "isolated" },
    title: "OTP Input",
    description:
      "A six digit verification flow with paste support, a gliding focus ring, and animated helper and error copy.",
    descriptionZh:
      "六位验证码输入：支持整段粘贴、焦点环滑动，提示与错误文案带过渡。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: [
      ...block("otp-input"),
      {
        path: "registry/uiora/lib/use-code-slots.ts",
        target: "components/uiora/lib/use-code-slots.ts",
        type: "registry:lib",
      },
    ],
    sampleData: ["registry/uiora/blocks/otp-input/otp-input.data.ts"],
    whenToUse:
      "Verification codes from email or SMS, including two-factor code entry. Use `password-field` for secrets people type from memory and `input` for any other text.",
    whenToUseZh:
      "邮件或短信验证码，以及双因素验证码输入。记住后手动输入的密码用 password-field；其他文本用 input。",
  },
  {
    name: "sign-in",
    title: "Sign In",
    description:
      "A sign in card that moves from email to a six digit code to a signed in account, with passkey and single sign-on buttons.",
    descriptionZh:
      "从邮箱到六位验证码再到登录完成的登录卡片，附带通行密钥与单点登录按钮。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/avatar", "@uiora/button", "@uiora/input", "@uiora/otp-input"],
    files: block("sign-in"),
    sampleData: ["registry/uiora/blocks/sign-in/sign-in.data.ts"],
    whenToUse:
      "The entry screen of an app with passwordless email code sign in, passkeys, and single sign-on. Use `login-centered`, `login-split`, or `login-immersive` for full page password layouts; use `signup-form` to create an account.",
    whenToUseZh:
      "免密邮箱验证码登录的应用入口页，同时支持通行密钥与单点登录。整页密码登录用 login-centered、login-split 或 login-immersive；注册用 signup-form。",
  },
  {
    name: "login-centered",
    preview: { strategy: "isolated" },
    title: "Centered Login",
    description:
      "A passkey-first sign in and sign up card on a quiet ring backdrop that morphs through email and a six digit code.",
    descriptionZh:
      "以通行密钥为主的居中登录 / 注册卡片，环形线背景，邮箱与六位验证码步骤平滑变形。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/button", "@uiora/input", "@uiora/otp-input"],
    files: block("login-centered"),
    sampleData: ["registry/uiora/blocks/login-centered/login-centered.data.ts"],
    whenToUse:
      "A full screen sign in or sign up page where passkeys are the main method and email codes are the fallback. Use `login-split` for password sign in beside a brand photo and `login-immersive` for magic link auth over a full bleed photo.",
    whenToUseZh:
      "以通行密钥为主、邮箱验证码兜底的整页登录或注册。带品牌照片的密码登录用 login-split；整幅照片上的魔法链接登录用 login-immersive。",
  },
  {
    name: "signup-form",
    title: "Signup Form",
    description:
      "An account creation card with single sign-on, field validation, password strength, product updates, and a completion state.",
    descriptionZh:
      "账号注册卡片：单点登录、字段校验、密码强度、产品更新订阅与完成状态。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/button", "@uiora/checkbox", "@uiora/input", "@uiora/password-field"],
    files: block("signup-form"),
    sampleData: ["registry/uiora/blocks/signup-form/signup-form.data.ts"],
    whenToUse:
      "The client side of an email and password sign-up with optional social providers and a product updates opt-in. Use `sign-in` or `login-split` for returning users and `otp-input` for passwordless sign-up.",
    whenToUseZh:
      "邮箱密码注册的客户端表单，可选社交登录与产品更新订阅。老用户登录用 sign-in 或 login-split；免密注册用 otp-input。",
  },
  {
    name: "login-split",
    preview: { strategy: "isolated" },
    title: "Login Split",
    description:
      "A split sign in screen: an email-first form that morphs into a password step beside a brand photo.",
    descriptionZh:
      "左右分栏的登录页：先输入邮箱，再平滑进入密码步骤，另一侧为品牌照片。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("login-split"),
    sampleData: ["registry/uiora/blocks/login-split/login-split.data.ts"],
    whenToUse:
      "Password-based sign in with an email-first step beside a brand photo. Use `login-centered` for passkey-first auth, `login-immersive` for magic links, and `signup-form` for account creation.",
    whenToUseZh:
      "带品牌照片的邮箱优先密码登录。通行密钥优先用 login-centered；魔法链接用 login-immersive；注册用 signup-form。",
  },
  {
    name: "login-immersive",
    preview: { strategy: "isolated" },
    title: "Immersive Login",
    description:
      "A glass magic link card over dusk photography that folds its envelope shut once the link is sent.",
    descriptionZh:
      "覆在黄昏山景上的玻璃魔法链接卡片，发送后信封折合收起。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("login-immersive"),
    sampleData: ["registry/uiora/blocks/login-immersive/login-immersive.data.ts"],
    whenToUse:
      "A magic link sign in page with a strong brand photo behind a glass card. Use `login-centered` for passkey-first auth with an email code and `login-split` for a quieter password layout.",
    whenToUseZh:
      "品牌照片上覆玻璃卡片的魔法链接登录。通行密钥加验证码用 login-centered；更安静的密码布局用 login-split。",
  },
  {
    name: "onboarding-illustration",
    title: "Onboarding Illustration",
    description:
      "A compact onboarding card whose line illustration moves through folder, files, team, and badge scenes.",
    descriptionZh:
      "紧凑的新手引导卡片，线稿插画依次经过文件夹、文件、团队与徽章场景。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("onboarding-illustration"),
    sampleData: ["registry/uiora/blocks/onboarding-illustration/onboarding-illustration.data.ts"],
    whenToUse:
      "A short first-run dialog in a document or workspace product with three or four steps that each need a simple picture. Use `onboarding-checklist` for tasks people complete over time.",
    whenToUseZh:
      "文档或工作台产品的首次引导弹窗，三到四个步骤各配一张简单插图。长期完成的任务清单用 onboarding-checklist。",
  },
  {
    name: "multi-step-form",
    title: "Multi-step Form",
    description:
      "A guided form that presents one decision at a time with a progress list, Back and Continue actions, and a success state.",
    descriptionZh:
      "一次只呈现一个决定的引导表单，带进度列表、返回与继续操作以及成功状态。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("multi-step-form"),
    sampleData: ["registry/uiora/blocks/multi-step-form/multi-step-form.data.ts"],
    whenToUse:
      "Onboarding or intake flows split into a few short steps that need Back and Continue, progress, and a success state. Use `stepper` for only the progress indicator and `onboarding-checklist` for tasks done outside a form.",
    whenToUseZh:
      "拆成几个短步骤的引导或信息采集流程，需要返回、继续、进度与成功状态。只展示进度用 stepper；表单之外的任务用 onboarding-checklist。",
  },
  {
    name: "two-factor-setup",
    title: "Two-factor Setup",
    description:
      "A three step authenticator app setup card: scan a code, confirm six digits, save backup codes, then an enabled state.",
    descriptionZh:
      "三步式验证器应用设置卡片：扫码、确认六位验证码、保存备用码，最后进入已启用状态。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: [
      ...block("two-factor-setup"),
      {
        path: "registry/uiora/lib/use-code-slots.ts",
        target: "components/uiora/lib/use-code-slots.ts",
        type: "registry:lib",
      },
    ],
    sampleData: ["registry/uiora/blocks/two-factor-setup/two-factor-setup.data.ts"],
    whenToUse:
      "Turning on authenticator app two-factor from account or workspace security settings, including enforced onboarding after sign-in. Use `otp-input` for SMS or email codes only and `security-settings` for a full security page.",
    whenToUseZh:
      "在账户或工作区安全设置中开启验证器双因素，包括登录后的强制引导。仅短信或邮件验证码用 otp-input；完整安全页用 security-settings。",
  },
  {
    name: "magic-link",
    title: "Magic Link",
    description:
      "A passwordless sign in card with inline email validation, a sealing envelope, inbox shortcuts, and a resend countdown.",
    descriptionZh:
      "免密登录卡片：邮箱内联校验、信封折合动画、收件箱快捷入口与重发倒计时。",
    type: "registry:block",
    kind: "block",
    category: "认证",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("magic-link"),
    sampleData: ["registry/uiora/blocks/magic-link/magic-link.data.ts"],
    whenToUse:
      "Passwordless sign in or sign up by email link with optional Google and GitHub sign in, or B2B work email gates. Use `login-centered` for one time codes typed into the app and `login-split` for full page imagery layouts.",
    whenToUseZh:
      "邮件链接免密登录或注册，可选 Google 与 GitHub 登录，也适合 B2B 工作邮箱门槛。应用内输入验证码用 login-centered；整页图片布局用 login-split。",
  },
  {
    name: "settings-page",
    title: "Settings Page",
    description:
      "An account settings page with a gliding section nav, inline profile fields, notification switches, security rules, billing details, and a save bar that morphs in as you edit.",
    descriptionZh:
      "账户设置页：分区导航滑动高亮、资料字段、通知开关、安全规则与账单信息，编辑时保存条平滑出现。",
    type: "registry:block",
    kind: "block",
    status: "stable",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/avatar",
      "@uiora/button",
      "@uiora/input",
      "@uiora/segmented-control",
      "@uiora/select",
      "@uiora/switch",
      "@uiora/motion-tokens",
    ],
    files: block("settings-page"),
    sampleData: ["registry/uiora/blocks/settings-page/settings-page.data.ts"],
    whenToUse:
      "A personal or workspace settings area that combines profile, notifications, security, and billing in one page with a persistent save bar. Use `settings-command` when people need to search across many settings; use `notification-preferences` for a dedicated routing matrix.",
    whenToUseZh:
      "把资料、通知、安全与账单合并在一个页面，并带常驻保存条的账户或工作区设置。设置项很多需要搜索时用 settings-command；专门的路由矩阵用 notification-preferences。",
  },
  {
    name: "settings-command",
    preview: { strategy: "isolated" },
    title: "Settings Command",
    description:
      "Workspace settings with a search field that grows into a command palette, grouped results, suggested changes, and inline controls.",
    descriptionZh:
      "工作区设置：搜索框展开为命令面板，分组结果、推荐修改与就地控件。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/avatar",
      "@uiora/button",
      "@uiora/kbd",
      "@uiora/switch",
      "@uiora/motion-tokens",
    ],
    files: block("settings-command"),
    sampleData: ["registry/uiora/blocks/settings-command/settings-command.data.ts"],
    whenToUse:
      "A workspace settings surface with dozens of options where search and keyboard access matter more than browsing. Use `settings-page` for a compact account page; use `notification-preferences` for per-event delivery.",
    whenToUseZh:
      "设置项很多、搜索与键盘操作比浏览更重要的工区设置页。紧凑的账户页用 settings-page；逐事件投递设置用 notification-preferences。",
  },
  {
    name: "security-settings",
    title: "Security Settings",
    description:
      "A security page with password changes, two-factor authentication, passkeys, active sessions, and account recovery in one reviewable stack.",
    descriptionZh:
      "安全设置页：修改密码、双因素验证、通行密钥、活跃会话与账户恢复集中在一组可审阅的卡片中。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/badge",
      "@uiora/button",
      "@uiora/checkbox",
      "@uiora/copy-button",
      "@uiora/hold-to-confirm",
      "@uiora/password-field",
      "@uiora/password-strength",
      "@uiora/otp-input",
      "@uiora/motion-tokens",
    ],
    files: block("security-settings"),
    sampleData: ["registry/uiora/blocks/security-settings/security-settings.data.ts"],
    whenToUse:
      "A dedicated security page for password, two-factor, passkeys, sessions, and recovery. Use `two-factor-setup` for only the authenticator flow; use `settings-page` when security is one pane among several.",
    whenToUseZh:
      "包含密码、双因素、通行密钥、会话与恢复的独立安全页。仅验证器流程用 two-factor-setup；安全只是多个分区之一时用 settings-page。",
  },
  {
    name: "billing-overview",
    title: "Billing Overview",
    description:
      "A billing page with the current plan, usage meters, payment method, invoice history, and a plan picker that quotes proration before confirming.",
    descriptionZh:
      "账单页：当前套餐、用量计量、支付方式、发票历史，以及确认前计算按比例费用的套餐选择器。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/animated-counter",
      "@uiora/avatar",
      "@uiora/badge",
      "@uiora/button",
      "@uiora/input",
      "@uiora/segmented-control",
    ],
    files: block("billing-overview"),
    sampleData: ["registry/uiora/blocks/billing-overview/billing-overview.data.ts"],
    whenToUse:
      "A subscription billing page that combines plan, usage, payment method, and invoices. Use `usage-billing` when metered usage and spend alerts are the main story; use `spend-alert` for a single threshold rule.",
    whenToUseZh:
      "把套餐、用量、支付方式与发票合在一起的订阅账单页。计量用量与支出告警是重点时用 usage-billing；单个阈值规则用 spend-alert。",
  },
  {
    name: "cancel-flow",
    title: "Cancel Flow",
    description:
      "A three step cancellation flow: pick a reason, review a tailored offer or pause instead, then hold to confirm.",
    descriptionZh:
      "三步取消流程：选择原因、查看针对性挽留方案或暂停订阅，最后按住确认。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/animated-counter",
      "@uiora/avatar",
      "@uiora/badge",
      "@uiora/button",
      "@uiora/hold-to-confirm",
      "@uiora/textarea",
      "@uiora/motion-tokens",
    ],
    files: block("cancel-flow"),
    sampleData: ["registry/uiora/blocks/cancel-flow/cancel-flow.data.ts"],
    whenToUse:
      "A subscription cancellation flow that needs a reason, a save offer or pause option, and an irreversible final confirmation. Use `confirm-morph` for a single destructive action and `billing-overview` for plan management.",
    whenToUseZh:
      "需要原因、挽留方案或暂停选项，以及不可逆最终确认的订阅取消流程。单个破坏性动作用 confirm-morph；套餐管理用 billing-overview。",
  },
  {
    name: "spend-alert",
    title: "Spend Alert",
    description:
      "A spend alert editor with a snapping threshold slider, period controls, budget input, email, Slack, and PagerDuty destinations, a hard stop, and a live message preview.",
    descriptionZh:
      "支出告警编辑器：可吸附的阈值滑杆、周期控制、预算输入、Email / Slack / PagerDuty 目标、硬性停止与实时消息预览。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/button", "@uiora/switch"],
    files: block("spend-alert"),
    sampleData: ["registry/uiora/blocks/spend-alert/spend-alert.data.ts"],
    whenToUse:
      "A single spend threshold with notification destinations and an optional hard stop. Use `usage-billing` for the full usage and invoice picture; use `billing-overview` for subscription plans.",
    whenToUseZh:
      "带通知目标与可选硬性停止的单一支出阈值。完整用量与发票用 usage-billing；订阅套餐用 billing-overview。",
  },
  {
    name: "usage-billing",
    preview: { strategy: "isolated" },
    title: "Usage & Billing",
    description:
      "A usage and billing page with a projected spend chart, service meters, alert editing, invoice downloads, and a prorated upgrade sheet.",
    descriptionZh:
      "用量与账单页：预测支出图、服务计量、告警编辑、发票下载与按比例计费的升级面板。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/animated-counter",
      "@uiora/button",
      "@uiora/text-morph",
      "@uiora/motion-tokens",
    ],
    files: block("usage-billing"),
    sampleData: ["registry/uiora/blocks/usage-billing/usage-billing.data.ts"],
    whenToUse:
      "A metered product's usage and billing page with a spend projection, service limits, alerts, invoices, and plan upgrades. Use `billing-overview` for a simpler subscription page; use `spend-alert` for one threshold rule.",
    whenToUseZh:
      "计量产品的用量与账单页，包含支出预测、服务限额、告警、发票与套餐升级。更简单的订阅页用 billing-overview；单条阈值规则用 spend-alert。",
  },
  {
    name: "onboarding-survey",
    preview: { strategy: "isolated" },
    title: "Onboarding Survey",
    description:
      "A one-question-at-a-time onboarding survey that personalizes a setup checklist, supports keyboard answers, and ends with an editable summary.",
    descriptionZh:
      "逐题式新手引导问卷：根据回答生成个性化清单，支持键盘作答，并以可编辑的总结收尾。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/kbd",
      "@uiora/text-shimmer",
      "@uiora/motion-tokens",
    ],
    files: block("onboarding-survey"),
    sampleData: ["registry/uiora/blocks/onboarding-survey/onboarding-survey.data.ts"],
    whenToUse:
      "A first-run survey that turns a few answers into a personalized checklist before the workspace opens. Use `onboarding-checklist` for a checklist without questions and `multi-step-form` for data collection that needs Back and Continue.",
    whenToUseZh:
      "首次进入时用几个问题生成个性化清单的引导问卷。不需要提问的清单用 onboarding-checklist；需要返回与继续的信息采集用 multi-step-form。",
  },
  {
    name: "notification-preferences",
    preview: { strategy: "isolated" },
    title: "Notification Preferences",
    description:
      "A notification routing matrix of events by channel with column ripple toggles, per-row mute, debounced autosave with undo, a project overrides drawer, and a live preview of every enabled channel.",
    descriptionZh:
      "按事件与通道排列的通知路由矩阵：整列涟漪切换、逐行静音、防抖自动保存与撤销、项目覆盖抽屉，以及每个已启用通道的实时预览。",
    type: "registry:block",
    kind: "block",
    category: "设置",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/avatar",
      "@uiora/button",
      "@uiora/drawer",
      "@uiora/select",
      "@uiora/cx",
      "@uiora/motion-tokens",
    ],
    files: block("notification-preferences"),
    sampleData: ["registry/uiora/blocks/notification-preferences/notification-preferences.data.ts"],
    whenToUse:
      "A dedicated notifications screen with many event types across several channels, per-project exceptions, and a preview of what each channel will send. Use `settings-page` for a few notification switches; use `settings-command` for searchable workspace settings.",
    whenToUseZh:
      "事件类型多、通道多，需要按项目设例外并预览各通道效果的独立通知页。少量通知开关用 settings-page；可搜索的工作区设置用 settings-command。",
  },
  {
    name: "file-upload",
    title: "File Upload",
    description:
      "A file selection and upload block with drag and drop, type and size validation, per-file progress, retry, removal, and keyboard access.",
    descriptionZh:
      "文件选择与上传区块：支持拖放、类型与大小校验、逐文件进度、失败重试、删除与键盘操作。",
    type: "registry:block",
    kind: "block",
    category: "媒体",
    status: "beta",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("file-upload"),
    sampleData: ["registry/uiora/blocks/file-upload/file-upload.data.ts"],
    whenToUse:
      "A document or media intake where people need to see constraints, upload progress, and recover from invalid files. Use `input` for a single short text value and `avatar` for a profile image crop.",
    whenToUseZh:
      "需要展示约束、上传进度并可从无效文件恢复的文档或媒体收集场景。单个短文本值用 input；头像裁切用 avatar。",
  },
  {
    name: "page-header",
    preview: { strategy: "isolated" },
    title: "Page Header",
    description:
      "A project page header that folds into a compact bar as you scroll, with tabs whose counts roll.",
    descriptionZh:
      "随滚动折叠为紧凑栏的项目页头，带计数滚动的标签页与完整项目元数据。",
    type: "registry:block",
    kind: "block",
    status: "stable",
    category: "应用外壳",
    dependencies: [
      "motion",
      "lucide-react",
      "@radix-ui/react-tabs",
      "@radix-ui/react-dropdown-menu",
    ],
    registryDependencies: [
      "@uiora/animated-counter",
      "@uiora/avatar",
      "@uiora/avatar-group",
      "@uiora/badge",
      "@uiora/button",
      "@uiora/progress",
      "@uiora/motion-tokens",
    ],
    files: [
      ...block("page-header"),
      {
        path: "registry/uiora/lib/use-copy-feedback.ts",
        target: "components/uiora/lib/use-copy-feedback.ts",
        type: "registry:lib",
      },
    ],
    sampleData: ["registry/uiora/blocks/page-header/page-header.data.ts"],
    whenToUse:
      "The top of a project, repository, or record page with status, people, progress, and tabs. Use standalone tabs or breadcrumb when the page only needs navigation.",
    whenToUseZh:
      "需要状态、成员、进度和标签页的项目、仓库或记录页顶部。只需要导航时用独立的 tabs 或 breadcrumb。",
  },
  {
    name: "command-palette",
    preview: { strategy: "isolated" },
    title: "Command Palette",
    description:
      "A complete keyboard-driven action surface with search, grouped results, icons, and shortcuts.",
    descriptionZh:
      "完整的键盘驱动命令面板，带搜索、分组结果、图标与快捷键。",
    type: "registry:block",
    kind: "block",
    status: "stable",
    category: "应用外壳",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/kbd", "@uiora/motion-tokens"],
    files: block("command-palette"),
    sampleData: [
      "registry/uiora/blocks/command-palette/command-palette.data.ts",
    ],
    whenToUse:
      "App-wide command search opened with Cmd or Ctrl plus K, quick navigation, and actions from one input. Use combobox for form values and dropdown-menu for a short action list.",
    whenToUseZh:
      "用 Cmd 或 Ctrl 加 K 打开的应用级命令搜索，在同一个输入框中跳转和操作。表单取值用 combobox；少量动作列表用 dropdown-menu。",
  },
  {
    name: "notification-center",
    preview: { strategy: "isolated" },
    title: "Notification Center",
    description:
      "A bell-triggered notification popover with unread state, expandable rows, and bulk actions.",
    descriptionZh:
      "铃铛触发的通知浮层，带未读状态、可展开行与批量操作。",
    type: "registry:block",
    kind: "block",
    status: "stable",
    category: "应用外壳",
    dependencies: ["@radix-ui/react-popover", "motion", "lucide-react"],
    registryDependencies: ["@uiora/avatar", "@uiora/motion-tokens"],
    files: block("notification-center"),
    sampleData: [
      "registry/uiora/blocks/notification-center/notification-center.data.ts",
    ],
    whenToUse:
      "A persistent inbox of product updates behind a header bell, with read state and dismissal. Use toast-stack for transient messages and inbox-triage for a full-page inbox.",
    whenToUseZh:
      "顶栏铃铛后的持久产品更新收件箱，需要有已读与忽略状态。短暂消息用 toast-stack；整页收件箱用 inbox-triage。",
  },
  {
    name: "empty-states",
    title: "Empty States",
    description:
      "Four empty states in one morphing illustration, switched with keyboard-accessible tabs.",
    descriptionZh:
      "同一幅插画在四个空状态间形变，并用可键盘操作的标签页切换。",
    type: "registry:block",
    kind: "block",
    status: "stable",
    category: "应用外壳",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/button", "@uiora/motion-tokens"],
    files: [
      ...block("empty-states"),
      {
        path: "registry/uiora/blocks/empty-states/empty-states-art.ts",
        target: "components/uiora/blocks/empty-states/empty-states-art.ts",
        type: "registry:file",
      },
    ],
    sampleData: ["registry/uiora/blocks/empty-states/empty-states.data.ts"],
    whenToUse:
      "No results, offline, inbox zero, and missing-page moments with one illustration language. Use empty-state for a simpler single state and skeleton while content is loading.",
    whenToUseZh:
      "需要统一插画语言的搜索无结果、离线、收件箱清零与页面不存在场景。更简单的单一空态用 empty-state；内容加载中用 skeleton。",
  },
  {
    name: "status-dot",
    title: "Status Dot",
    description:
      "A small status mark for online, busy, away, degraded or offline; each state has its own shape, a calm pulse while live, and a label that morphs without a width jump.",
    descriptionZh:
      "小型状态标记，覆盖在线、忙碌、离开、降级与离线；每种状态各有形状，在线时带平静脉冲，标签切换时宽度不跳动。",
    type: "registry:ui",
    category: "活动",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("status-dot"),
    whenToUse:
      "Presence next to a person's name or avatar, or service and device health in a list or header. Use `badge` for a labelled status pill with a background; use `alert` when the status needs explanation or an action.",
    whenToUseZh:
      "用在人名或头像旁表示在线状态，或在列表、页头里表示服务与设备健康。需要带背景的标签式状态用 badge；状态需要说明或操作时用 alert。",
  },
  {
    name: "theme-switcher",
    preview: { strategy: "isolated" },
    title: "Theme Switcher",
    description:
      "One light and dark toggle with four motion presets — reveal, eclipse, split and rise — chosen through the variant prop.",
    descriptionZh:
      "一个浅色/深色切换控件，通过 variant 属性选择 reveal、eclipse、split、rise 四种过渡。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/button", "@uiora/cx"],
    files: ui("theme-switcher"),
    whenToUse:
      "A light and dark appearance toggle in a header or settings panel. It is controlled: the page owns the theme and can run its own view transition on change. Choose the transition with the variant prop.",
    whenToUseZh:
      "放在页头或设置面板里的浅色/深色外观切换。组件受控：主题由页面持有，可在切换时运行页面自己的视图过渡。过渡方式由 variant 属性选择。",
  },
  {
    name: "slot-text",
    title: "Slot Text",
    description:
      "Text and numbers that spin into their new value on staggered slot machine reels.",
    descriptionZh: "文字与数字像老虎机滚轮一样依次滚动到新值。",
    type: "registry:ui",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("slot-text"),
    whenToUse:
      "Prices, stats and launch moments where a number or short label changes and deserves a beat. Use `animated-counter` for a figure that rolls when scrolled into view; use plain text when nothing changes.",
    whenToUseZh:
      "价格、统计与发布时刻，数值或短标签变化时值得给一拍。进入视口才滚动的数字用 animated-counter；内容不变时用普通文本。",
  },
  {
    name: "site-footer",
    title: "Site Footer",
    description:
      "A website footer in three layouts — link columns with a newsletter, a single quiet row, and a closing variant where an oversized brand mark rises and fades at the edge.",
    descriptionZh:
      "三种布局的网站页脚：带订阅表单的链接分栏、单行简洁版，以及超大品牌标识从底边上浮淡出的收尾版。",
    type: "registry:block",
    kind: "block",
    category: "导航",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/badge",
      "@uiora/button",
      "@uiora/segmented-control",
      "@uiora/motion-tokens",
    ],
    files: block("site-footer"),
    sampleData: ["registry/uiora/blocks/site-footer/site-footer.data.ts"],
    whenToUse:
      "The bottom of a marketing or product site with navigation, legal and social links, a newsletter, and a system status. Use `breadcrumb` for in-page location and `card` for the surrounding content.",
    whenToUseZh:
      "营销或产品站点底部，包含导航、法务与社交链接、订阅表单与系统状态。页面位置用 breadcrumb；周边内容用 card。",
  },
  {
    name: "stats-band",
    title: "Stats Band",
    description:
      "A band of headline metrics that count up on scroll, with a switch between a plain row and an illustrated world map.",
    descriptionZh:
      "进入视口时数字滚动到位的亮眼指标带，可在纯数字行与插画世界地图之间切换。",
    type: "registry:block",
    kind: "block",
    category: "图表",
    dependencies: ["motion"],
    registryDependencies: [
      "@uiora/segmented-control",
      "@uiora/motion-tokens",
    ],
    files: [
      ...block("stats-band"),
      {
        path: "registry/uiora/blocks/stats-band/stats-band-world.ts",
        target: "components/uiora/blocks/stats-band/stats-band-world.ts",
        type: "registry:file",
      },
    ],
    sampleData: ["registry/uiora/blocks/stats-band/stats-band.data.ts"],
    whenToUse:
      "A strip of proof points on a landing page, such as totals or growth figures. Use `metric-card` for a single KPI with context and `animated-counter` for one standalone number.",
    whenToUseZh:
      "落地页上的佐证数据条，例如总量或增长数字。需要上下文的单一 KPI 用 metric-card；单独一个数字用 animated-counter。",
  },
  {
    name: "plan-comparison",
    title: "Plan Comparison",
    description:
      "Two plans side by side with a billing switch, an animated feature count, a differences-only filter, and a selected-plan highlight.",
    descriptionZh:
      "并排展示两个套餐，带计费周期切换、特性数量动画、仅看差异筛选与选中套餐高亮。",
    type: "registry:block",
    kind: "block",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/segmented-control",
      "@uiora/switch",
      "@uiora/motion-tokens",
    ],
    files: block("plan-comparison"),
    sampleData: ["registry/uiora/blocks/plan-comparison/plan-comparison.data.ts"],
    whenToUse:
      "A pricing page comparing a couple of tiers feature by feature, with a monthly or yearly switch. Use `comparison-table` when many columns compete and `billing-toggle` for a standalone period switch.",
    whenToUseZh:
      "逐项对比两三个套餐的定价页，带按月或按年切换。多列竞争时用 comparison-table；独立的周期切换用 billing-toggle。",
  },
  {
    name: "logo-marquee",
    title: "Logo Marquee",
    description:
      "An infinite, pause-on-hover marquee of customer logos that loops seamlessly and can play or pause on demand.",
    descriptionZh:
      "无限滚动的客户 Logo 走马灯，悬停暂停、无缝循环，并可手动播放或暂停。",
    type: "registry:block",
    kind: "block",
    category: "媒体",
    dependencies: ["lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/motion-tokens",
    ],
    files: block("logo-marquee"),
    sampleData: ["registry/uiora/blocks/logo-marquee/logo-marquee.data.ts"],
    whenToUse:
      "A social-proof row of customer or partner logos on a landing page. Use `stats-band` for numbers and `cta-section` for the closing call to action.",
    whenToUseZh:
      "落地页上展示客户或合作伙伴 Logo 的信任背书行。数字用 stats-band；收尾行动号召用 cta-section。",
  },
  {
    name: "cta-section",
    title: "CTA Section",
    description:
      "A closing call-to-action in three layouts — centered with faces, split beside a setup card, or a dismissible banner.",
    descriptionZh:
      "三种布局的收尾行动号召：带头像的居中版、与安装步骤卡并排的分栏版，以及可关闭的横幅版。",
    type: "registry:block",
    kind: "block",
    category: "卡片",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/segmented-control",
      "@uiora/motion-tokens",
    ],
    files: block("cta-section"),
    sampleData: ["registry/uiora/blocks/cta-section/cta-section.data.ts"],
    whenToUse:
      "The end of a marketing page that asks the reader to start, book a demo, or learn more. Use `faq-section` for questions before the close and `plan-comparison` for pricing.",
    whenToUseZh:
      "营销页末尾，邀请读者开始、预约演示或了解更多。收尾前的问题用 faq-section；定价用 plan-comparison。",
  },
  {
    name: "faq-section",
    title: "FAQ Section",
    description:
      "A frequently-asked-questions section with an accordion, two-column categories, and a searchable layout that filters live.",
    descriptionZh:
      "常见问题区块：手风琴、双栏分类，以及实时筛选的可搜索布局。",
    type: "registry:block",
    kind: "block",
    category: "展开",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/search-field",
      "@uiora/segmented-control",
      "@uiora/motion-tokens",
    ],
    files: block("faq-section"),
    sampleData: ["registry/uiora/blocks/faq-section/faq-section.data.ts"],
    whenToUse:
      "Answers to common objections near the bottom of a page or in a help center. Use `accordion` for a generic collapsible list and `contact-section` when people still need to reach a human.",
    whenToUseZh:
      "页面底部或帮助中心里针对常见疑问的回答。通用的可折叠列表用 accordion；还需要联系真人时用 contact-section。",
  },
  {
    name: "contact-section",
    title: "Contact Section",
    description:
      "A contact section in three layouts — a validated form that morphs into a confirmation, a list of channels with a morphing detail panel, and office cards with live local times.",
    descriptionZh:
      "三种布局的联系区块：校验后变形成确认态的表单、带变形详情面板的渠道列表，以及显示当地实时时间的办公室卡片。",
    type: "registry:block",
    kind: "block",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/avatar",
      "@uiora/button",
      "@uiora/copy-button",
      "@uiora/input",
      "@uiora/segmented-control",
      "@uiora/textarea",
      "@uiora/motion-tokens",
    ],
    files: block("contact-section"),
    sampleData: ["registry/uiora/blocks/contact-section/contact-section.data.ts"],
    whenToUse:
      "A contact or support page that collects messages, lists ways to reach the team, or shows office locations. Use `faq-section` for self-serve answers and `cta-section` to invite action.",
    whenToUseZh:
      "收集留言、列出联系渠道或展示办公地点的联系或支持页。自助解答用 faq-section；邀请行动用 cta-section。",
  },
  {
    name: "comparison-table",
    title: "Comparison Table",
    description:
      "A responsive comparison table that pins a highlighted column, collapses to a stacked layout when narrow, and lets the reader pick which columns to show.",
    descriptionZh:
      "响应式对比表格：高亮列固定、变窄时折叠为堆叠布局，并允许读者选择显示哪些列。",
    type: "registry:block",
    kind: "block",
    category: "表格",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: [
      "@uiora/button",
      "@uiora/motion-tokens",
    ],
    files: block("comparison-table"),
    sampleData: ["registry/uiora/blocks/comparison-table/comparison-table.data.ts"],
    whenToUse:
      "Comparing several products, plans, or competitors across many attributes. Use `plan-comparison` for two tiers with prices and `data-table` for sortable records.",
    whenToUseZh:
      "在多个属性上比较若干产品、套餐或竞品。两个带价格的套餐用 plan-comparison；可排序记录用 data-table。",
  },
  {
    name: "spotlight-card",
    title: "Spotlight Card",
    description:
      "A card whose surface follows the pointer with a soft accent spotlight.",
    descriptionZh:
      "表面跟随指针移动、带柔和强调色聚光的卡片。",
    type: "registry:ui",
    kind: "component",
    status: "beta",
    contract: "contracts/spotlight-card.contract.json",
    category: "卡片",
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("spotlight-card"),
    whenToUse:
      "A small number of premium surfaces that need to feel alive, such as a pricing highlight or a featured case study. Use `card` for static content and lists; do not use the spotlight on every card, because constant motion competes with the content.",
    whenToUseZh:
      "少量需要“活起来”的重点面板，例如定价高亮、精选案例。静态内容与列表用 card；不要给每张卡片都加聚光，持续运动会和内容抢注意力。",
  },
  {
    name: "media-player",
    title: "Media Player",
    description:
      "An audio player with cover art, a three-track playlist, seek, skip, and volume with mute.",
    descriptionZh:
      "带封面、三首曲目列表、进度跳转、上一首/下一首与音量静音控制的音频播放器。",
    type: "registry:block",
    kind: "block",
    status: "beta",
    contract: "contracts/media-player.contract.json",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("media-player"),
    sampleData: ["registry/uiora/blocks/media-player/media-player.data.ts"],
    whenToUse:
      "A small audio collection such as a podcast, sample pack, or playlist that needs transport, seek, volume, and a visible queue. Use a compact now-playing widget when the queue is secondary; use a recorder when people need to capture audio.",
    whenToUseZh:
      "播客、采样包或播放列表等小型音频集合，需要播放控制、进度、音量与可见队列时使用。队列次要时用紧凑的正在播放组件；需要录制音频时用录音组件。",
  },
  {
    name: "sidebar",
    preview: { strategy: "isolated" },
    title: "Sidebar",
    description:
      "A set of four application sidebars: a compact navigation rail, a workspace navigator, an inbox, and a documentation tree with an outline.",
    descriptionZh:
      "四种应用侧栏：紧凑导航栏、工作区导航、收件箱，以及带文章大纲的文档树。",
    type: "registry:block",
    kind: "block",
    status: "beta",
    contract: "contracts/sidebar.contract.json",
    category: "应用外壳",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: [
      ...block("sidebar"),
      {
        path: "registry/uiora/blocks/sidebar/sidebar-primitives.tsx",
        target: "components/uiora/blocks/sidebar/sidebar-primitives.tsx",
        type: "registry:file",
      },
      {
        path: "registry/uiora/blocks/sidebar/sidebar-rail.tsx",
        target: "components/uiora/blocks/sidebar/sidebar-rail.tsx",
        type: "registry:file",
      },
      {
        path: "registry/uiora/blocks/sidebar/workspace-sidebar.tsx",
        target: "components/uiora/blocks/sidebar/workspace-sidebar.tsx",
        type: "registry:file",
      },
      {
        path: "registry/uiora/blocks/sidebar/inbox-sidebar.tsx",
        target: "components/uiora/blocks/sidebar/inbox-sidebar.tsx",
        type: "registry:file",
      },
      {
        path: "registry/uiora/blocks/sidebar/docs-sidebar.tsx",
        target: "components/uiora/blocks/sidebar/docs-sidebar.tsx",
        type: "registry:file",
      },
    ],
    sampleData: ["registry/uiora/blocks/sidebar/sidebar.data.ts"],
    whenToUse:
      "Persistent application navigation across a workspace: choose the rail for compact global navigation, the workspace sidebar for projects and favorites, the inbox for message triage, and the docs sidebar for a documentation tree with an article outline.",
    whenToUseZh:
      "工作区中的常驻应用导航：全局导航用紧凑栏，项目与收藏用工作区侧栏，消息处理用收件箱，文档阅读用带文章大纲的文档树。",
  },
  {
    name: "search-results",
    preview: { strategy: "isolated" },
    title: "Search Results",
    description:
      "A faceted workspace search page with suggestions, filter chips, mixed doc, person and file results, keyboard navigation and a preview pane.",
    descriptionZh:
      "带搜索建议、筛选标签、文档/成员/文件混合结果、键盘导航与预览面板的工作区搜索页。",
    type: "registry:block",
    kind: "block",
    status: "beta",
    contract: "contracts/search-results.contract.json",
    category: "应用外壳",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("search-results"),
    sampleData: ["registry/uiora/blocks/search-results/search-results.data.ts"],
    whenToUse:
      "A full search page for a workspace or knowledge base that returns several kinds of content at once and lets people narrow by type, team and edit date before opening a result.",
    whenToUseZh:
      "需要同时返回多种内容的工作区或知识库完整搜索页；可按类型、团队与编辑时间收窄范围，并在打开前预览结果。",
  },
  {
    name: "selection-toolbar",
    title: "Selection Toolbar",
    description:
      "A floating bulk action bar with a rolling selection count, inline actions and a clear control.",
    descriptionZh:
      "带滚动计数、批量操作与清除按钮的悬浮选择工具条。",
    type: "registry:block",
    kind: "block",
    status: "beta",
    contract: "contracts/selection-toolbar.contract.json",
    category: "应用外壳",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: block("selection-toolbar"),
    sampleData: ["registry/uiora/blocks/selection-toolbar/selection-toolbar.data.ts"],
    whenToUse:
      "Bulk actions for checkbox-selectable tables and grids. Show it only while items are selected and place it near the collection, for example fixed at the bottom center.",
    whenToUseZh:
      "复选框可选的表格与网格的批量操作。仅在有选中项时显示，并靠近集合放置，例如固定在底部居中。",
  },
  {
    name: "dot-grid",
    preview: { strategy: "isolated" },
    title: "Dot Grid",
    description:
      "A dot field that bulges around the pointer like a lens and ripples from every click.",
    descriptionZh:
      "随指针像透镜一样隆起、并在每次点击时荡开涟漪的点阵背景。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx"],
    files: ui("dot-grid"),
    whenToUse:
      "A hero, empty state, or sign in panel that should feel alive without video. Use a static dot pattern when nothing should move, and avoid placing it behind dense reading or data.",
    whenToUseZh:
      "首屏、空状态或登录面板需要不靠视频也显得有生命力时使用。不需要运动时用静态点阵；不要放在密集阅读或数据内容背后。",
  },
  {
    name: "dot-matrix-loader",
    preview: { strategy: "isolated" },
    title: "Dot Matrix Loader",
    description:
      "Dot grid loaders that play a pattern while waiting, fill in their own order as progress arrives, and resolve into a check or cross drawn in dots.",
    descriptionZh:
      "点阵加载器：等待时播放图案，收到进度后按图案自身顺序填充，结束时用点阵画出勾或叉。",
    type: "registry:ui",
    status: "beta",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx"],
    files: ui("dot-matrix-loader"),
    whenToUse:
      "A compact loading state on an upload, export, sync, or device card where a generic spinner feels flat and the result should land in place. Use `progress` for a plain bar and `skeleton` for content placeholders.",
    whenToUseZh:
      "上传、导出、同步或设备卡片上的紧凑加载状态，通用转圈显得平淡且结果需要原地落位时使用。普通进度条用 progress；内容占位用 skeleton。",
  },
  {
    name: "feedback-morph",
    preview: { strategy: "isolated" },
    title: "Feedback Morph",
    description:
      "A feedback button that becomes a form, then a thank-you, in one shape.",
    descriptionZh:
      "一个反馈按钮在同一外形中变成表单，再变成感谢状态。",
    type: "registry:ui",
    status: "beta",
    category: "浮层",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("feedback-morph"),
    whenToUse:
      "Quick in-context feedback on a page or feature where a mood and a short note are enough. Use `dialog` when contact details or attachments are required and `rating` for a standalone score.",
    whenToUseZh:
      "页面或功能上的快速反馈，只需要情绪与一句短评时使用。需要联系方式或附件时用 dialog；单独评分用 rating。",
  },
  {
    name: "folder-stack",
    preview: { strategy: "isolated" },
    title: "Folder Stack",
    description:
      "A folder that falls open and fans its photos out like a hand of cards, with a fly-out preview.",
    descriptionZh:
      "会翻开并把照片像手牌一样扇形展开的文件夹，点击照片飞入预览。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("folder-stack"),
    whenToUse:
      "A small set of images that belong together, such as a moodboard, album, project assets, or message attachments. Use a plain grid or `infinite-moodboard` for large galleries and a table for files people scan.",
    whenToUseZh:
      "属于同一组的小批图片，例如情绪板、相册、项目素材或消息附件。大片图库用普通网格或 infinite-moodboard；需要浏览大量文件时用表格。",
  },
  {
    name: "gooey-menu",
    preview: { strategy: "isolated" },
    title: "Gooey Menu",
    description:
      "A floating action button whose actions bud off like liquid and merge back in.",
    descriptionZh:
      "悬浮操作按钮：动作像液体一样从按钮上生长、分离，并在关闭时重新融合。",
    type: "registry:ui",
    status: "beta",
    category: "菜单",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("gooey-menu"),
    whenToUse:
      "A floating create action on a mobile, canvas, or map screen with three to five quick choices. Use `dropdown-menu` for longer lists with descriptions and a plain button when there is only one action.",
    whenToUseZh:
      "移动端、画布或地图界面上带三到五个快捷动作的悬浮创建按钮。更长、需要说明的列表用 dropdown-menu；只有一个动作时用普通按钮。",
  },
  {
    name: "holo-card",
    preview: { strategy: "isolated" },
    title: "Holo Card",
    description:
      "A member card that tilts toward you with a holographic foil and flips to its back.",
    descriptionZh:
      "随指针倾斜、带全息箔层并可翻到背面的会员卡。",
    type: "registry:ui",
    status: "beta",
    category: "卡片",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("holo-card"),
    whenToUse:
      "One hero object such as a membership card, badge, achievement, or gift card reveal. Use `card` for ordinary content and avoid it for text people need to read carefully.",
    whenToUseZh:
      "会员卡、徽章、成就或礼品卡揭示等单个主角对象。普通内容用 card；需要认真阅读的文字不要放在全息卡片上。",
  },
  {
    name: "image-trail",
    preview: { strategy: "isolated" },
    title: "Image Trail",
    description:
      "Moving the pointer leaves a curated trail of photos that pop in, lean, and fade away.",
    descriptionZh:
      "指针移动时留下一串精心排序的照片，照片弹入、倾斜并逐渐淡出。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx"],
    files: ui("image-trail"),
    whenToUse:
      "A portfolio, travel, or studio hero where photos are the story and the first pointer move should surprise. Use `cover-flow` or a grid when every photo must be inspected.",
    whenToUseZh:
      "作品集、旅行或工作室首屏，照片就是叙事且第一次移动指针就应带来惊喜时使用。每张照片都需要仔细查看时用 cover-flow 或网格。",
  },
  {
    name: "infinite-moodboard",
    preview: { strategy: "isolated" },
    title: "Infinite Moodboard",
    description:
      "An endless board of photos you can throw around with momentum, where a click grows any photo to fill the frame.",
    descriptionZh:
      "可以带惯性甩动的无限照片板，点击任意照片会从原位放大并铺满画框。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("infinite-moodboard"),
    whenToUse:
      "Inspiration boards, portfolios, and brand galleries meant to be explored rather than counted. Use `carousel` when the order matters and a plain grid when the wheel must scroll the page.",
    whenToUseZh:
      "以探索为主、不需要计数的灵感板、作品集与品牌图库。顺序重要时用 carousel；滚轮必须用于页面滚动时用普通网格。",
  },
  {
    name: "ink-fluid",
    preview: { strategy: "isolated" },
    title: "Ink Fluid",
    description:
      "A real time fluid simulation behind your hero: the pointer stirs soft ink that swirls, settles, and fades.",
    descriptionZh:
      "首屏背后的实时流体模拟：指针搅动柔和墨迹，墨色旋转、沉降并淡出。",
    type: "registry:ui",
    status: "beta",
    category: "媒体",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx"],
    files: ui("ink-fluid"),
    whenToUse:
      "A landing hero, sign in screen, or empty state that should feel alive without video. Avoid it behind dense data or forms, and keep one instance per page.",
    whenToUseZh:
      "不靠视频也应有生命力的落地页首屏、登录页或空状态。不要放在密集数据或表单背后；每页只保留一个实例。",
  },
  {
    name: "install-snippet",
    preview: { strategy: "isolated" },
    title: "Install Snippet",
    description:
      "A get-started card with framework tabs, three numbered steps, highlighted snippets, and an API key that wipes into place.",
    descriptionZh:
      "快速开始卡片：框架标签、三步编号指引、高亮代码片段，以及擦入占位符的 API Key。",
    type: "registry:ui",
    status: "beta",
    category: "表格",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/copy-button", "@uiora/cx"],
    files: ui("install-snippet"),
    whenToUse:
      "An SDK, API, or CLI quickstart that must work across frameworks and includes creating an API key. Use `code-block` for one sample and link to full docs when setup has many branches.",
    whenToUseZh:
      "需要覆盖多个框架并包含创建 API Key 的 SDK、API 或 CLI 快速开始。单个代码示例用 code-block；设置流程分支很多时链接到完整文档。",
  },
  {
    name: "lightbox-gallery",
    preview: { strategy: "isolated" },
    title: "Lightbox Gallery",
    description:
      "A masonry photo gallery whose images grow from their grid slot into a gesture-driven full-screen viewer.",
    descriptionZh:
      "瀑布流照片图库；点击照片会从网格原位移入支持滑动、缩放与拖拽关闭的全屏查看器。",
    type: "registry:ui",
    status: "stable",
    category: "媒体",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("lightbox-gallery"),
    whenToUse:
      "Photo collections people browse and inspect up close, such as trips, portfolios, or listings. Use `carousel` for one inline row without a viewer and `dialog` for arbitrary content.",
    whenToUseZh:
      "适合需要逐张放大查看的照片集，例如旅行、作品集或房源。只需要单行浏览时用 carousel；任意内容用 dialog。",
  },
  {
    name: "link-unfurl",
    preview: { strategy: "isolated" },
    title: "Link Unfurl",
    description:
      "A message composer where pasted links resolve into expandable preview cards with loading, retry, collapse, and remove states.",
    descriptionZh:
      "消息输入框会把粘贴的链接解析成可展开预览卡，并完整显示加载、重试、折叠与移除状态。",
    type: "registry:ui",
    status: "stable",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("link-unfurl"),
    whenToUse:
      "A chat, comment, or notes composer where a pasted URL should explain what it points to before sending. Use `hover-card` when reading an existing link and `rich-text-editor` for long formatted documents.",
    whenToUseZh:
      "聊天、评论或笔记输入框需要在发送前预览粘贴链接时使用。阅读已有链接用 hover-card；长格式文档用 rich-text-editor。",
  },
  {
    name: "liquid-tab-bar",
    preview: { strategy: "isolated" },
    title: "Liquid Tab Bar",
    description:
      "Tabs with a draggable liquid lens that slides between sections, fills icons as it passes, and rolls badge counts.",
    descriptionZh:
      "带可拖动液体透镜的标签栏；选中态滑动时会填实图标，并让徽标数字逐位滚动。",
    type: "registry:ui",
    status: "stable",
    category: "导航",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/animated-counter"],
    files: ui("liquid-tab-bar"),
    whenToUse:
      "A handful of peer app sections with icons, optional counts, and a physical selection control. Use `tabs` for text-only panels and `segmented-control` for compact filters.",
    whenToUseZh:
      "少量同级应用分区，带图标、可选计数且需要实体感选中态时使用。纯文本面板用 tabs；紧凑筛选或视图切换用 segmented-control。",
  },
  {
    name: "live-visitors",
    preview: { strategy: "isolated" },
    title: "Live Visitors",
    description:
      "A realtime visitors card with rolling counts, arrival pings on a dotted world map, ranked pages, and conversion events.",
    descriptionZh:
      "实时访客卡片，包含滚动人数、点阵世界地图到访波纹、热门页面排行与转化事件。",
    type: "registry:ui",
    status: "stable",
    category: "活动",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: [
      ...ui("live-visitors"),
      {
        path: "registry/uiora/live-visitors/live-visitors-world.ts",
        target: "components/uiora/live-visitors/live-visitors-world.ts",
        type: "registry:file",
      },
    ],
    whenToUse:
      "A realtime site or app dashboard that answers who is here now and what just happened. Use charts for historical trends and a table for precise geographic reporting.",
    whenToUseZh:
      "需要即时了解当前在线人数与刚发生事件的站点或应用仪表盘。历史趋势用图表；精确地区报表用表格。",
  },
  {
    name: "morph-loader",
    preview: { strategy: "isolated" },
    title: "Morph Loader",
    description:
      "A compact SVG loader whose four strokes morph between shapes and fold into a check or cross when work finishes.",
    descriptionZh:
      "紧凑的 SVG 加载器，四条笔画可在不同形态间连续变形，并在结束时折叠成勾或叉。",
    type: "registry:ui",
    status: "stable",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("morph-loader"),
    whenToUse:
      "An upload, sync, or short task that needs a compact animated status and an inline success or failure result. Use `progress` when exact completion matters and `skeleton` for content placeholders.",
    whenToUseZh:
      "上传、同步或短任务需要紧凑动态状态与原位成功或失败结果时使用。需要精确完成度用 progress；内容占位用 skeleton。",
  },
  {
    name: "now-playing",
    preview: { strategy: "isolated" },
    title: "Now Playing",
    description:
      "A compact music player that grows into a full waveform player in one continuous shell.",
    descriptionZh:
      "紧凑音乐播放器，可在同一连续壳体中展开为带波形、时间与切歌控制的完整播放器。",
    type: "registry:ui",
    status: "stable",
    category: "媒体",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("now-playing"),
    whenToUse:
      "A music or podcast queue where one current track should expand into seeking and transport controls. Use a recorder for capture and a separate audio library when many tracks need browsing.",
    whenToUseZh:
      "音乐或播客队列需要把当前曲目展开为寻址与播放控制时使用。录音用 recorder；需要大量曲目浏览时使用独立音频库。",
  },
  {
    name: "observability-trace",
    preview: { strategy: "isolated" },
    title: "Observability Trace",
    description:
      "A distributed trace that builds a span waterfall and service map together, calling out slow paths and failures.",
    descriptionZh:
      "分布式追踪视图，会同步构建 span 瀑布图与服务关系图，并标出慢路径和失败节点。",
    type: "registry:ui",
    status: "stable",
    category: "图表",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("observability-trace"),
    whenToUse:
      "A request detail, incident, or debugging panel that explains one distributed trace and its slowest or failed hop. Use a metrics chart for aggregate trends and a log table for raw events.",
    whenToUseZh:
      "请求详情、事故或调试面板需要解释单条分布式链路及最慢或失败环节时使用。聚合趋势用指标图表；原始事件用日志表格。",
  },
  {
    name: "orbit-logos",
    preview: { strategy: "isolated" },
    title: "Orbit Logos",
    description:
      "An integrations showcase with logos orbiting a central product mark, filterable details, and connect states.",
    descriptionZh:
      "集成展示组件，品牌标识围绕中心产品标记运行，并可筛选详情、显示连接状态。",
    type: "registry:ui",
    status: "stable",
    category: "卡片",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("orbit-logos"),
    whenToUse:
      "An integrations directory or product ecosystem showcase where selection opens connection details. Use a plain logo wall when no action follows and a data table for many comparable integrations.",
    whenToUseZh:
      "集成目录或产品生态展示，选择标识后会打开连接详情时使用。不需要后续操作的标识墙用普通展示；大量可比集成用表格。",
  },
  {
    name: "orbit-menu",
    preview: { strategy: "isolated" },
    title: "Orbit Menu",
    description:
      "A radial action menu that opens from a press or drag and lets people choose an action by angle.",
    descriptionZh:
      "径向操作菜单，可按住拖选或点击展开，并通过角度与磁吸提示确定动作。",
    type: "registry:ui",
    status: "stable",
    category: "菜单",
    dependencies: ["lucide-react"],
    registryDependencies: ["@uiora/cx"],
    files: ui("orbit-menu"),
    whenToUse:
      "Three to six spatial actions on a canvas, photo, or touch surface where press and drag is faster than a list. Use `dropdown-menu` for text-heavy commands and `gooey-menu` for linear quick actions.",
    whenToUseZh:
      "画布、照片或触控界面上的三到六个空间化操作，按住拖选比列表更快时使用。文字较多的命令用 dropdown-menu；线性快捷操作用 gooey-menu。",
  },
  {
    name: "photo-grid",
    preview: { strategy: "isolated" },
    title: "Photo Grid",
    description:
      "A zoomable photo library with favorite counts, an in-place viewer and a scrubbable filmstrip.",
    descriptionZh:
      "支持捏合切换列数的相册，带收藏计数、原位展开的查看器和可拖动胶片条。",
    type: "registry:ui",
    status: "stable",
    category: "媒体",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/animated-counter"],
    files: ui("photo-grid"),
    whenToUse:
      "Browse a dense collection at several scales. Use lightbox-gallery for masonry or carousel for a single row.",
    whenToUseZh:
      "适合按不同密度浏览旅行或作品相册。瀑布流用 lightbox-gallery，单行轮播用 carousel。",
  },
  {
    name: "prize-wheel",
    preview: { strategy: "inline" },
    title: "Prize Wheel",
    description:
      "A weighted prize wheel with flick and hold gestures, a ticking pointer and a copyable reward.",
    descriptionZh:
      "支持甩动和长按蓄力的加权抽奖转盘，带弹性指针和可复制的奖励码。",
    type: "registry:ui",
    status: "stable",
    category: "活动",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/copy-button"],
    files: ui("prize-wheel"),
    whenToUse:
      "Reveal a promotional reward with a deliberate spin. Use a static card for an already known benefit.",
    whenToUseZh:
      "适合活动抽奖、邀请奖励揭晓。直接展示已有权益时用 card。",
  },
  {
    name: "product-gallery",
    preview: { strategy: "inline" },
    title: "Product Gallery",
    description:
      "Product photos with a magnifying lens, fullscreen viewer, thumbnail rail and color-dependent sizes.",
    descriptionZh:
      "商品图库，提供局部放大镜、全屏查看、缩略图轨道及颜色与尺码的库存联动。",
    type: "registry:ui",
    status: "stable",
    category: "媒体",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("product-gallery"),
    whenToUse:
      "Inspect a product and choose an available variant. Use carousel for a sequence of independent slides.",
    whenToUseZh:
      "适合需要查看材质细节、选择颜色和尺码的商品详情。独立的幻灯片用 carousel。",
  },
  {
    name: "referral-card",
    preview: { strategy: "inline" },
    title: "Referral Card",
    description:
      "A referral program with link sharing, email invitations, conversion stages and milestone rewards.",
    descriptionZh:
      "邀请奖励卡，支持分享链接、批量邮件邀请、转化跟踪和里程碑奖励。",
    type: "registry:ui",
    status: "stable",
    category: "卡片",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/copy-button", "@uiora/animated-counter"],
    files: ui("referral-card"),
    whenToUse:
      "Help members invite friends and track their credit. Use share-sheet for sharing a single document.",
    whenToUseZh:
      "适合用户邀请好友并跟踪转化和奖励。单个文件分享用 share-sheet。",
  },
  {
    name: "sand-text",
    preview: { strategy: "isolated" },
    title: "Sand Text",
    description:
      "A granular headline that pours into place, scatters under a pointer and settles back into the letters.",
    descriptionZh:
      "沙粒汇聚成文字，指针可拨散颗粒，静置后字形自动修复。",
    type: "registry:ui",
    status: "stable",
    category: "文本效果",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx"],
    files: ui("sand-text"),
    whenToUse:
      "Give one short title a tactile entrance. Use text-reveal for paragraphs or a plain heading for long copy.",
    whenToUseZh:
      "适合单行短标题的粒子动效。段落入场用 text-reveal，长文用普通标题。",
  },
  {
    name: "share-sheet",
    preview: { strategy: "inline" },
    title: "Share Sheet",
    description:
      "A compact share action with link access, channels, recent recipients and inline confirmation.",
    descriptionZh:
      "从按钮展开的分享面板，含链接权限、分享渠道、最近联系人和发送确认。",
    type: "registry:ui",
    status: "stable",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/copy-button", "@uiora/animated-counter"],
    files: ui("share-sheet"),
    whenToUse:
      "Share a file with recent collaborators. Use share-access for ongoing permission management.",
    whenToUseZh:
      "适合向最近协作者分享文件或链接。长期成员权限管理用 share-access。",
  },
  {
    name: "sheet-stack",
    preview: { strategy: "inline" },
    title: "Sheet Stack",
    description:
      "Nested draggable sheets with depth, focus restoration and responsive dialog presentation.",
    descriptionZh:
      "可逐层下钻和拖动返回的面板栈，自动适配底部面板和居中对话框。",
    type: "registry:ui",
    status: "stable",
    category: "浮层",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("sheet-stack"),
    whenToUse:
      "Drill into a short sequence of related settings while retaining context. Use bottom-sheet for a single level.",
    whenToUseZh:
      "适合在一组相关设置中逐层深入并保留上层状态。单层移动面板用 bottom-sheet。",
  },
  {
    name: "skeleton-morph",
    preview: { strategy: "inline" },
    title: "Skeleton Morph",
    description:
      "Measured placeholders resolve into their content in reading order while the surrounding layout resizes.",
    descriptionZh:
      "骨架按阅读顺序伸展至内容实测尺寸并淡出，外框高度随之过渡。",
    type: "registry:ui",
    status: "stable",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("skeleton-morph"),
    whenToUse:
      "Load a multi-part card with a known layout. Use skeleton for a simple placeholder and progress for a measured task.",
    whenToUseZh:
      "适合布局已知、内容分块加载的卡片。简单占位用 skeleton，确定进度用 progress。",
  },
  {
    name: "slide-to-confirm",
    preview: { strategy: "inline" },
    title: "Slide to Confirm",
    description:
      "A deliberate slide gesture with a liquid trail, spring return and asynchronous confirmation states.",
    descriptionZh:
      "带液体拖尾的滑动确认控件，支持弹性复位、异步等待、成功和失败重试。",
    type: "registry:ui",
    status: "stable",
    category: "手势",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("slide-to-confirm"),
    whenToUse:
      "Prevent accidental taps on a routine action. Use hold-to-confirm when remaining still is preferable.",
    whenToUseZh:
      "适合需要避免误触的日常确认操作。更适合在原位长按时用 hold-to-confirm。",
  },
  {
    name: "social-proof-toast",
    preview: { strategy: "inline" },
    title: "Social Proof Toast",
    description:
      "A timed stack of recent activity with verification labels, hover expansion and individual dismissal.",
    descriptionZh:
      "定时轮播近期活动的通知堆栈，支持认证标记、悬停展开和逐条关闭。",
    type: "registry:ui",
    status: "stable",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
    files: ui("social-proof-toast"),
    whenToUse:
      "Show recent customer activity on a landing page. Use toast-stack for application feedback.",
    whenToUseZh:
      "适合在落地页展示客户近期动态。应用操作反馈用 toast-stack。",
  },
];

export function getRegistryItem(name: string): RegistryItem | undefined {
  return registry.find((item) => item.name === name);
}

/** 读取 kind，未声明时视为 component。 */
export function kindOf(item: RegistryItem): RegistryKind {
  return item.kind ?? "component";
}

/** 读取成熟度，未声明时视为 beta。 */
export function statusOf(item: RegistryItem): RegistryStatus {
  return item.status ?? "beta";
}

/** 组件目录名：component 保持在 uiora/<name>，其余按 kind 分段。 */
export function itemDirOf(item: RegistryItem): string {
  const kind = kindOf(item);
  return kind === "component"
    ? `registry/uiora/${item.name}`
    : `registry/uiora/${kind}/${item.name}`;
}

export const componentItems = registry.filter(
  (item) => item.type === "registry:ui",
);
