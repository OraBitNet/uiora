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
    | "展开"
    | "卡片"
    | "浮层"
    | "消息"
    | "进度"
    | "头像";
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
    registryDependencies: ["@uiora/motion-tokens", "@uiora/tooltip"],
    files: ui("floating-button-group"),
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
      "删除、撤销访问或丢弃草稿等需要就地确认的动作。后果需要多行说明时不要用它；误触几乎不可能时用 hold-to-confirm。",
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
      "删除、撤销等破坏性动作，且后果已经在屏幕上可见。需要先阅读说明时不要用它；安全且可撤销的动作用 button。",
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
      "评论、动态或发布说明上的轻量表态，需要计数与多人叠加。只想表达单一长期状态时用 action-swap；只展示计数时用纯文本即可。",
  },
  {
    name: "dropdown-menu",
    title: "Dropdown Menu",
    description: "锚定在触发器上的动作列表，一个高亮在选项之间滑动。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("dropdown-menu"),
    whenToUse:
      "行或卡片上的一组命令，触发器应当常驻可见，例如重命名、复制与删除。某个动作是默认操作时用 split-button；对内容对象做右键操作时用 context-menu；账户入口用 user-menu。",
  },
  {
    name: "context-menu",
    title: "Context Menu",
    description: "贴近内容对象的右键菜单，同时支持键盘打开。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("context-menu"),
    whenToUse:
      "文件、卡片或行上的次要操作，屏幕上不出现菜单按钮时更安静，并且需要 Shift+F10 键盘入口。动作值得常驻触发器时用 dropdown-menu；触屏列表用 swipe-actions；目标自己需要点击行为时不要用它。",
  },
  {
    name: "user-menu",
    title: "User Menu",
    description:
      "头像后的账户菜单：身份、账户入口、主题与退出登录，窄屏变成底部抽屉。",
    type: "registry:ui",
    category: "菜单",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("user-menu"),
    whenToUse:
      "应用顶栏唯一的账户入口，集中身份、账户链接、主题与退出登录，窄屏自动变成底部抽屉。通用命令列表用 dropdown-menu；只需要深浅色切换时用独立的主题切换控件。",
  },
  {
    name: "input",
    title: "Input",
    description:
      "单行文本输入，标签、描述与错误提示齐全，辅助文案中的数字会滚动更新。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("input"),
    whenToUse:
      "表单里的姓名、邮箱、标题等单行取值，需要错误与说明就近呈现。多行内容用 textarea；读多写少、就地重命名的字段用 inline-edit。",
  },
  {
    name: "textarea",
    title: "Textarea",
    description:
      "多行文本输入，用于备注、简介与较长内容，可带实时字数统计。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("textarea"),
    whenToUse:
      "简介、备注、反馈等自由多行文本，尤其适合实时字数统计。单行取值用 input；页面上就地编辑的段落用 inline-edit 的多行模式。",
  },
  {
    name: "password-field",
    title: "Password Field",
    description:
      "带显示与隐藏切换的密码输入，眼睛图标通过划线表达当前状态。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("password-field"),
    whenToUse:
      "登录、确认密码等需要临时查看的敏感输入。创建或修改密码、需要强度反馈时用 password-strength；非敏感值用 input。",
  },
  {
    name: "password-strength",
    title: "Password Strength",
    description:
      "新建密码输入，含四段强度计、规则清单与随输入变化的强度文案。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("password-strength"),
    whenToUse:
      "注册与修改密码，规则需要随输入逐条点亮。登录用 password-field；与密码无关的进度展示用 progress。",
  },
  {
    name: "search-field",
    title: "Search Field",
    description:
      "受控搜索输入，清空按钮在固定槽位内缩放出现，字段宽度不跳动。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("search-field"),
    whenToUse:
      "就地过滤可见的列表、表格或看板。空间紧张的页头搜索用 expanding-search；搜索用于确定表单取值时用下拉或组合框。",
  },
  {
    name: "expanding-search",
    title: "Expanding Search",
    description:
      "图标展开成搜索框，输入时在下方展示分组结果、建议与滑动高亮。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expanding-search"),
    whenToUse:
      "页头或工具栏空间紧张，但需要结果预览与快速跳转。就地过滤当前列表用 search-field；跨应用命令搜索用命令面板。",
  },
  {
    name: "inline-edit",
    title: "Inline Edit",
    description:
      "文本原位变成输入框，乐观保存，失败时回滚并提供重试。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("inline-edit"),
    whenToUse:
      "读多写少的单个标题或描述，例如项目名称。多个字段需要一起提交时用普通表单与 input / textarea；字段应始终看起来可编辑时也用 input。",
  },
  {
    name: "number-field",
    title: "Number Field",
    description:
      "有上下界的数字输入，带步进按钮、滚动数字与拖动标签微调。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("number-field"),
    whenToUse:
      "座位数、数量等有上下界、需要精确取值的数字。只要大致位置时用滑块；电话、邮编这类数字串用 input。",
  },
  {
    name: "money-input",
    title: "Money Input",
    description:
      "金额输入：实时千分位、稳定宽度、滚动数字，输出最小货币单位。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("money-input"),
    whenToUse:
      "支付、转账、预算等由用户手输的金额，尤其需要切换币种或快捷加数。非货币数字用 number-field；从区间挑选价格用滑块。",
  },
  {
    name: "phone-input",
    title: "Phone Input",
    description: "电话输入：国家选择器、随输入格式化，输出 E.164。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("phone-input"),
    whenToUse:
      "注册、结算、双因素设置中需要国际号码并落库为 E.164 的表单。只存自由文本、从不拨号时用 input 的 tel 类型；验证码用独立控件。",
  },
  {
    name: "scrub-input",
    title: "Scrub Input",
    description: "设计工具式数字输入：拖动标签微调，可输入算式与单位。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("scrub-input"),
    whenToUse:
      "属性面板里的位置、尺寸、旋转、透明度等既要拖动微调又要精确输入的值。普通表单的加减按钮数字用 number-field；关注范围用滑块。",
  },
  {
    name: "tag-input",
    title: "Tag Input",
    description: "把短文本变成可删除的标签，支持键盘挑选与去重提示。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tag-input"),
    whenToUse:
      "标签、关键词、邮箱等由用户自由添加的短值列表。取值来自固定选项时用多选或 chip-group；只有一个值时用 input。",
  },
  {
    name: "mention-input",
    title: "Mention Input",
    description:
      "支持 @ 人与 # 频道的多行输入，提及作为整体 token 并可序列化。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("mention-input"),
    whenToUse:
      "评论、回复、任务描述里需要 @ 人、# 频道并保留引用 id 的输入。纯文本备注用 textarea；独立的一串标签用 tag-input。",
  },
  {
    name: "shortcut-recorder",
    title: "Shortcut Recorder",
    description:
      "把按键组合录制为键帽，带冲突提示、按键展示与可搜索速查表。",
    type: "registry:ui",
    category: "文本输入",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("shortcut-recorder"),
    whenToUse:
      "设置页重映射快捷键，或用 ShortcutList 做速查表、ShortcutKbd 在菜单与提示里展示按键。只展示固定组合时直接用 ShortcutKbd；纯触屏产品不要用它。",
  },
  {
    name: "select",
    title: "Select",
    description:
      "紧凑的下拉选择：当前值随列表方向滚动，菜单贴合触发器宽度。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["@radix-ui/react-select", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("select"),
    whenToUse:
      "地区、排序、状态等固定短列表的单选，且需要随表单原生提交。列表很长或需要输入筛选时用 combobox；可以多选时用 multi-select。",
  },
  {
    name: "combobox",
    title: "Combobox",
    description:
      "可以在输入框里直接搜索并选择的单选字段，结果高度随之平滑变化。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("combobox"),
    whenToUse:
      "时区、城市、成员等长列表的单选，用户更愿意输入关键字。只有十来个固定选项且无需输入时用 select；自由文本用 input。",
  },
  {
    name: "multi-select",
    title: "Multi Select",
    description:
      "从固定列表里多选，选中项以 chip 呈现，超出部分收进 +N 计数。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("multi-select"),
    whenToUse:
      "标签、负责人、可见范围等从固定选项中多选的紧凑字段。选项很少且应常驻可见时用 chip-group；值由用户自由输入时用 tag-input。",
  },
  {
    name: "morph-select",
    title: "Morph Select",
    description:
      "触发器展开成选项面板的选择器，带滑行高亮、分组、type-ahead 与可选搜索。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("morph-select"),
    whenToUse:
      "属性面板、设置项里几十到几百个选项的分组选择，希望展开动作本身有明确的空间关系。选项少用 select；主要靠打字检索时用 combobox。",
  },
  {
    name: "chip-group",
    title: "Chip Group",
    description:
      "可随时开关的筛选 chip：选中时勾选形变，长列表折叠为 +N more。",
    type: "registry:ui",
    category: "选择",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("chip-group"),
    whenToUse:
      "主题、状态、标签等常驻可见的多面筛选。空间紧张、选项需要收进弹层时用 multi-select；表单里需要提交的多个勾选用 checkbox。",
  },
  {
    name: "switch",
    title: "Switch",
    description: "立即生效的开关，滑块按下时拉伸，松手后弹簧落位。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["@radix-ui/react-switch", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("switch"),
    whenToUse:
      "设置项里立即生效的开与关，例如通知与公开范围。表单中随提交一起生效的多选用 checkbox；少量互斥选项用 radio-group。",
  },
  {
    name: "checkbox",
    title: "Checkbox",
    description: "二元选择，勾选标记在半选时形变为横线。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["@radix-ui/react-checkbox", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("checkbox"),
    whenToUse:
      "表单里可独立勾选的多项，或「全选」这类半选状态。立即生效的设置用 switch；少量互斥选项用 radio-group。",
  },
  {
    name: "radio-group",
    title: "Radio Group",
    description: "一组始终可见的单选，高亮条在选项之间滑行。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("radio-group"),
    whenToUse:
      "2 到 5 个互斥且需要说明的可见选项。选项很多或需要输入筛选时用 select 与 combobox；需要价格或图标时用 radio-cards。",
  },
  {
    name: "radio-cards",
    title: "Radio Cards",
    description: "可选择的选项卡片，选中环在卡片之间滑行，带价格与说明槽位。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("radio-cards"),
    whenToUse:
      "套餐、配送方式等需要价格、图标或多行说明的单选。只有一行文字时用 radio-group；可多选时用 chip-group。",
  },
  {
    name: "segmented-control",
    title: "Segmented Control",
    description: "2 到 5 个视图之间切换的分段控件，选中块随选择滑行。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("segmented-control"),
    whenToUse:
      "同一份数据的少量视图切换，例如列表与网格。整块内容需要替换时用 tabs；独立的可按下动作用 toggle-group。",
  },
  {
    name: "toggle-group",
    title: "Toggle Group",
    description: "单行图标或文字开关，按压填充在选项之间滑行或各自淡入。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toggle-group"),
    whenToUse:
      "编辑器工具条里的加粗、对齐等可保持按下的动作。互斥的视图切换用 segmented-control；一次性命令用 button。",
  },
  {
    name: "rating",
    title: "Rating",
    description: "星级评分，支持半星、清除与随数值滚动的文案。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("rating"),
    whenToUse:
      "收集一到五分的评价。需要精确数值时用 number-field；只展示结果时用静态图标加文字。",
  },
  {
    name: "billing-toggle",
    title: "Billing Toggle",
    description: "按月与按年的周期切换，价格数字滚动到新金额。",
    type: "registry:ui",
    category: "开关",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("billing-toggle"),
    whenToUse:
      "定价页的计费周期切换，并与价格同步滚动。与价格无关的二元设置用 switch；多于两个周期用 segmented-control。",
  },
  {
    name: "slider",
    title: "Slider",
    description:
      "在轨道上拖动取值或取区间，滑钮跟手、越界回弹，拖动时浮出滚动数字气泡。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("slider"),
    whenToUse:
      "音量、亮度、筛选阈值等需要一个或一对数值的场景，取值过程本身需要可感知。精确数值由用户输入时用 number-field；离散的少量选项用 segmented-control。",
  },
  {
    name: "elastic-slider",
    title: "Elastic Slider",
    description:
      "越界时轨道像橡胶一样被拉长、松手回弹的单值滑块，带卡点与摆动的数值标签。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("elastic-slider"),
    whenToUse:
      "设置面板里希望手感成为主角的单值调节。需要区间、刻度标签或表单密度更高时用 slider；以刻度尺为主的精细取值用 ruler-slider。",
  },
  {
    name: "range-histogram-slider",
    title: "Range Histogram Slider",
    description:
      "叠在数据直方图上的价格区间滑块，区间内的柱子高亮，松手落在柱体边缘。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("range-histogram-slider"),
    whenToUse:
      "价格、面积等有真实分布数据的区间筛选，用户需要看到数据集中在哪。没有分布数据时用 slider；时间窗口用 window-range。",
  },
  {
    name: "ruler-slider",
    title: "Ruler Slider",
    description:
      "刻度尺在固定指针下滑动的单值滑块，带惯性、吸附与大号滚动读数。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("ruler-slider"),
    whenToUse:
      "身高、时长、额度等需要精细到单个刻度的取值，读数本身就是重要信息。粗略调节用 slider；区间用 lens-range。",
  },
  {
    name: "window-range",
    title: "Window Range",
    description:
      "面积图上的时间窗口：拖动两端缩放、拖动中间平移、甩动后惯性滑行，日期读数滚动更新。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("window-range"),
    whenToUse:
      "分析报表里选择时间窗口，同时需要看到数据形状的场景。按日历挑选精确日期用日期选择器；没有数据曲线可展示时用 slider。",
  },
  {
    name: "lens-range",
    title: "Lens Range",
    description:
      "细密刻度组成的双滑钮区间，滑钮附近的刻度像 dock 一样放大，预设值形成磁吸卡点，气泡在相遇时合并。",
    type: "registry:ui",
    category: "滑块",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("lens-range"),
    whenToUse:
      "薪资、预算等区间需要与几个参考值对齐时。普通单值或表单密度高的区间用 slider；沿刻度尺精确取单值用 ruler-slider。",
  },
  {
    name: "calendar",
    title: "Calendar",
    description:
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
      "预订、排期等需要始终看到整月的场景。只在弹层里挑一个日期用 date-picker；要选起止区间用 date-range-picker。",
  },
  {
    name: "date-picker",
    title: "Date Picker",
    description: "字段样式的日期选择：展开月历，日期读数逐段滚动。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/calendar"],
    files: ui("date-picker"),
    whenToUse:
      "表单里的开始日期、截止日期，需要本地化格式与可选范围限制。需要常驻整月用 calendar；起止区间用 date-range-picker。",
  },
  {
    name: "date-range-picker",
    title: "Date Range Picker",
    description:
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
      "报表、筛选、预订里的起止日期。只选单日用 date-picker；需要内联常驻月历时用 calendar。",
  },
  {
    name: "time-picker",
    title: "Time Picker",
    description:
      "按固定分钟步长的时刻列表，触发器上的时间像时钟一样滚动。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("time-picker"),
    whenToUse:
      "会议、提醒等一天内的具体时刻，值以 24 小时 HH:mm 保存。需要日期用 date-picker；允许任意时间输入时用 input。",
  },
  {
    name: "color-picker",
    title: "Color Picker",
    description:
      "色块展开成取色器：饱和区、色相与透明度滑道、格式切换、对比度读数与收藏色。",
    type: "registry:ui",
    category: "选择器",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("color-picker"),
    whenToUse:
      "主题色、标签色等需要精确取值的场景。只在一组预设色中选择时用 chip-group；需要 alpha 与格式转换时仍用它。",
  },
  {
    name: "emoji-picker",
    title: "Emoji Picker",
    description:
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
      "消息输入框、评论框、状态或页面图标等需要完整表情集与搜索的场景。少量固定回应用 reactions；短固定列表用 select。",
  },
  {
    name: "rich-text-editor",
    title: "Rich Text Editor",
    description:
      "轻量富文本编辑器：Markdown 快捷键、跟随选区的格式浮层、斜杠插入菜单，输出干净的 HTML 与 Markdown。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("rich-text-editor"),
    whenToUse:
      "评论、笔记、文章这类需要标题、列表、引用与链接的正文。纯文本用 textarea；唯一的结构是 @ 提及时用 mention-input；展示代码用 code-block。",
  },
  {
    name: "signature-pad",
    title: "Signature Pad",
    description:
      "手写签名板：笔迹随速度变粗细，支持撤销、清除、回放与 PNG / SVG 导出。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("signature-pad"),
    whenToUse:
      "合同、签收、授权这类需要手写笔迹的场景。只是确认姓名用 input；已有扫描件时用 file-dropzone；单纯防误触的确认用 hold-to-confirm。",
  },
  {
    name: "file-dropzone",
    title: "File Dropzone",
    description:
      "拖放、选择或粘贴文件的上传区，带逐文件进度、重试与折叠列表。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("file-dropzone"),
    whenToUse:
      "附件、凭证、批量素材等需要上传进度的场景。只弹一次系统选择框时用原生 input type=file；空页面上唯一的行动入口用 empty-state。",
  },
  {
    name: "avatar-upload",
    title: "Avatar Upload",
    description:
      "点击或拖入照片后原地放大成圆形裁剪台，拖动与缩放后经进度环上传，失败可重试。",
    type: "registry:ui",
    category: "编辑",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("avatar-upload"),
    whenToUse:
      "个人资料、团队头像、组织标识这类只需要一张方形图片的场景。多文件或文档上传用 file-dropzone；只展示头像用 avatar；需要自由裁切比例用专用裁剪工具。",
  },
  {
    name: "tabs",
    title: "Tabs",
    description:
      "同一对象下的对等视图切换，共享滑动选中块，面板带方向滑动与高度形变。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["@radix-ui/react-tabs", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tabs"),
    whenToUse:
      "同一对象的对等视图（概览、动态、设置），以及面板高度不一、需要弹性过渡的场景。紧凑的取值切换用 segmented-control；顺序阅读的分段内容用 accordion。",
  },
  {
    name: "breadcrumb",
    title: "Breadcrumb",
    description: "层级路径导航，最后一项为当前页，新增层级从左侧滑入。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("breadcrumb"),
    whenToUse:
      "展示页面在层级中的位置，或文件浏览这类需要在原地下钻的客户端路径。浏览整棵层级用 tree-view；切换同级视图用 tabs。",
  },
  {
    name: "pagination",
    title: "Pagination",
    description: "五格页码窗口与前后翻页，当前页标记随选择移动。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("pagination"),
    whenToUse:
      "分页的服务端结果与长表格。浏览幻灯片用 carousel；连续滚动的时间线不翻页。",
  },
  {
    name: "mega-menu-morph",
    title: "Mega Menu Morph",
    description:
      "共享一块浮层面板的站点页头，切换分区时面板形变、内容按方向滑入，窄屏折叠为手风琴面板。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("mega-menu-morph"),
    whenToUse:
      "营销站或产品站的顶部导航，3 到 6 个分区、每个分区有值得说明的多个目的地。单个动作列表用 dropdown-menu；应用内视图切换用侧边栏。",
  },
  {
    name: "toc-progress",
    title: "Toc Progress",
    description:
      "随阅读推进的目录：折线穿过嵌套标题、按滚动填充描边，并显示剩余阅读时间。",
    type: "registry:ui",
    category: "导航",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toc-progress"),
    whenToUse:
      "文档、指南、变更日志这类长文的目录。同级替代视图用 tabs；不足四个标题时用普通锚点列表。",
  },
  {
    name: "accordion",
    title: "Accordion",
    description:
      "一列可折叠的分区，同一时间只展开一项，标题箭头随展开状态旋转，带平滑高度过渡。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["@radix-ui/react-accordion", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("accordion"),
    whenToUse:
      "常见问题、设置分组等一列可折叠内容，同一时间只展开一项。需要同时展开多项时用可展开卡片；内容很短无需折叠时直接排版。",
  },
  {
    name: "expandable-card",
    title: "Expandable Card",
    description:
      "一张卡片，点击标题区就地展开补充详情，卡片随之变宽变高，收起时恢复紧凑外形。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expandable-card"),
    whenToUse:
      "列表里需要就地展开更多信息而不跳转的条目，例如成员、账单或任务。详情需要独立页面时改为跳转；纯文本折叠用可展开文本。",
  },
  {
    name: "expandable-text",
    title: "Expandable Text",
    description:
      "长文本按行数截断，末行柔化淡出，提供展开与收起，按钮文案随状态切换且只在真正溢出时出现。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("expandable-text"),
    whenToUse:
      "评论、简介、条款这类可能很长的段落，只占几行、按需展开。整段都要展示时直接排版；多段结构化内容用可展开卡片。",
  },
  {
    name: "resizable-panels",
    title: "Resizable Panels",
    description:
      "可拖拽分隔的多栏布局，栏宽可调、可折叠，分隔条支持键盘调整并带实时尺寸提示。",
    type: "registry:ui",
    category: "展开",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("resizable-panels"),
    whenToUse:
      "邮件客户端、编辑器、检查器这类需要用户自定栏宽的工作台。固定栏宽用普通网格；栏数很多、需要整体重排时用标签或折叠面板。",
  },
  {
    name: "scroll-area",
    title: "Scroll Area",
    description:
      "原生滚动容器，叠加会淡出的细滚动条，每条边按剩余内容渐隐提示，键盘与滚动吸附照常工作。",
    type: "registry:ui",
    category: "展开",
    dependencies: [],
    registryDependencies: [],
    files: ui("scroll-area"),
    whenToUse:
      "列表、侧栏、代码或长表单等需要限高滚动、又要保持滚动条轻量的区域。内容能一次放下时不必包裹；整页滚动交给浏览器即可。",
  },
  {
    name: "dialog",
    title: "Dialog",
    description:
      "聚焦的模态对话框，遮罩与面板柔入，标题与说明在切换时原地交叉淡入，适合必须打断的决策与短表单。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("dialog"),
    whenToUse:
      "确认、重命名、邀请等需要打断当前流程的短决策与短表单。长篇表单或需要保留页面上下文时改用 drawer；移动优先的次要任务用 bottom-sheet；轻量非模态内容用 popover。",
  },
  {
    name: "drawer",
    title: "Drawer",
    description:
      "从任一边缘滑出的侧面板，标题栏兼作拖拽把手，越过三分之一或快速甩动即关闭，遮罩随位置淡变。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("drawer"),
    whenToUse:
      "筛选、设置、记录详情等需要保留页面上下文的长表单或侧面板。短决策用 dialog；移动优先且需要停靠点的面板用 bottom-sheet；无需遮罩的小面板用 popover。",
  },
  {
    name: "bottom-sheet",
    title: "Bottom Sheet",
    description:
      "移动优先的底部面板，在多个停靠高度之间跟随手指移动，松手后按速度落位或关闭，抓取条支持键盘操作。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("bottom-sheet"),
    whenToUse:
      "手机上的详情、筛选、分享等次要任务，先露出 peek 高度再展开到接近全屏。任何尺寸都需要打断的决策用 dialog；宽屏侧面板用 drawer；不应压暗页面的小内容用 popover。",
  },
  {
    name: "popover",
    title: "Popover",
    description:
      "锚定在触发元素旁的小型浮层，点击打开、非模态，面板从触发边轻推入场，空间不足时自动换边。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-popover"],
    registryDependencies: [],
    files: ui("popover"),
    whenToUse:
      "分享设置、轻量筛选表单等包含交互内容的非模态面板。短悬停标签用 tooltip；只读预览用 hover-card；必须阻断页面的选择用 dialog，命令列表用 dropdown-menu。",
  },
  {
    name: "hover-card",
    title: "Hover Card",
    description:
      "悬停或键盘聚焦后出现的只读预览卡，指针可移入卡片继续阅读，人物、链接与引用都可在不离开页面的情况下预览。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-popover", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("hover-card"),
    whenToUse:
      "提及、头像、作者名或链接的预览，点击仍需保留用于导航。纯文本标签用 tooltip；内容含按钮或输入时用 popover；自己的账号入口用 user-menu。",
  },
  {
    name: "tooltip",
    title: "Tooltip",
    description:
      "图标按钮与截断文本的一行提示，首次延迟出现，之后在提示之间即时切换，文本变化时气泡弹性调整尺寸。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-tooltip", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("tooltip"),
    whenToUse:
      "工具栏图标按钮的短标签，或悬停/聚焦时展开完整文本。含链接与控件的内容用 popover；丰富预览用 hover-card；触摸设备上看不到的信息不应只放在这里。",
  },
  {
    name: "share-access",
    title: "Share Access",
    description:
      "分享与权限面板：邮箱芯片与建议、就地切换角色、移除可撤销、链接访问与复制链接，所有变化都在原位落定。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("share-access"),
    whenToUse:
      "文档、看板或项目的分享按钮，用于邀请成员并管理谁可以查看或编辑。只有一条公开链接时用 copy-button；需要席位与套餐的整工作区邀请用独立页面。",
  },
  {
    name: "confirm-popover",
    title: "Confirm Popover",
    description:
      "破坏性按钮就地长成确认卡片，展示后果、可选的输入确认词、确认进度与成功或失败反馈，随后折回按钮。",
    type: "registry:ui",
    category: "浮层",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("confirm-popover"),
    whenToUse:
      "危险区里的删除、转移所有权、撤销成员等需要一句后果说明又不能丢掉行上下文的操作。可撤销的移除用撤销提示；工具栏的一词确认用 confirm-morph；多步决策用 dialog。",
  },
  {
    name: "alert",
    title: "Alert",
    description:
      "页面或表单里的持久提示：状态图标、标题与说明，切换语气时图标形变、文案更替且高度弹性适配，关闭时折叠收起。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("alert"),
    whenToUse:
      "需要一直留在内容流里的提示，例如即将到期的卡片、表单级错误或可关闭的站点通知。只汇报一次动作结果时用 toast；没有内容可展示时用空状态；必须先作答才能继续时用 dialog。",
  },
  {
    name: "toast",
    title: "Toast",
    description:
      "单条可滑走的确认提示：入场时绘制勾选、内容变化时原地形变，支持自动消失与横向甩出关闭。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toast"),
    whenToUse:
      "由本地状态控制的单条成功确认，例如保存、复制或同步完成。应用级的通知队列用 toast-stack；需要长期停留的页内提示用 alert；放置位置由调用方决定。",
  },
  {
    name: "toast-stack",
    title: "Toast Stack",
    description:
      "应用级通知队列：通知从底边升起、旧通知收拢成阶梯、悬停或聚焦时展开，支持类型、操作、原地更新与滑走关闭。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("toast-stack"),
    whenToUse:
      "异步结果、错误与撤销等应用级通知，或 loading 提示完成后原地变成成功/失败。单条本地确认用 toast；需要长期停留的页内提示用 alert；需要可回看历史时用通知中心。",
  },
  {
    name: "announcement-bar",
    title: "Announcement Bar",
    description:
      "站点顶部的细条公告：多条消息轮播、暂停环、行动链接与实时倒计时，关闭时折叠并可在本地记住。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("announcement-bar"),
    whenToUse:
      "站点级促销、发布或维护通知，置于页头之上。只与某个区块或表单相关的提示用 alert；汇报刚刚完成的动作用 toast；需要征求同意时用 cookie-consent。",
  },
  {
    name: "cookie-consent",
    title: "Cookie Consent",
    description:
      "同意条可以长成偏好面板，再折叠成小型重开按钮：按类别开关、记住选择、支持受控与版本失效重问。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/button", "@uiora/switch"],
    files: ui("cookie-consent"),
    whenToUse:
      "营销站或应用首次征求 cookie 与追踪同意，且需要按类别选择、日后可重新打开。无需选择的全站通告用 announcement-bar；一次性自动消失的提示用 toast；必须阻断页面直至决定时用 dialog。",
  },
  {
    name: "undo-toast",
    title: "Undo Toast",
    description:
      "可撤销的归档与删除：行在原位收起让下方补位，倒计时提示合并连续操作，Undo 或快捷键把每一行放回原处。",
    type: "registry:ui",
    category: "消息",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("undo-toast"),
    whenToUse:
      "收件箱、通知、任务或文件列表里可逆的归档与删除，以及需要一次摘要多行操作的批量整理。不可逆的破坏性操作先用 confirm-popover 说明后果；与删除无关的通用通知用 toast-stack。",
  },
  {
    name: "progress",
    title: "Progress",
    description:
      "带标签与计数的线性进度条：填充在弹簧上推进，完成时变绿并画出勾，计数宽度预留以免跳动。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("progress"),
    whenToUse:
      "上传、导入、安装这类有明确总量、需要展示已用百分比的任务进度。未知总时长的等待用 skeleton；分步流程用 stepper；配额占用用 usage-meter。",
  },
  {
    name: "skeleton",
    title: "Skeleton",
    description:
      "内容加载前的占位骨架：头像与多行文本逐拍脉冲，进入真实内容时交叉淡出。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("skeleton"),
    whenToUse:
      "已知内容形状、正在拉取列表或详情时的占位。有明确百分比的加载用 progress；操作结果的短暂反馈用 toast；已经确定无需提示的空态用空状态说明。",
  },
  {
    name: "stepper",
    title: "Stepper",
    description:
      "多步流程指示器：当前步放大、完成步打勾、连接线随进度填充，支持横向与纵向以及回跳。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("stepper"),
    whenToUse:
      "顺序明确的注册、结账或向导，且允许查看与回跳已完成步骤。只需展示整体百分比的用 progress；可展开阅读的分段内容用 accordion；对等视图切换用 tabs。",
  },
  {
    name: "countdown",
    title: "Countdown",
    description:
      "目标时刻倒计时：数字按位滚动、到点触发回调，可按单位裁剪并支持紧凑行内形态。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("countdown"),
    whenToUse:
      "发布、开售或活动开始前的固定时刻倒计时。只需要剩余阅读时间等粗略估计时用 toc-progress；展示已完成度用 progress；加载等待用 skeleton。",
  },
  {
    name: "usage-meter",
    title: "Usage Meter",
    description:
      "配额使用条：分段按类别堆叠、超出限额以斜纹提示，悬停或聚焦预览单类用量，达阈值切换警示状态。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("usage-meter"),
    whenToUse:
      "存储、席位或额度这类由多类消费合计、需要对照上限的用量展示。单一任务进度用 progress；无上限的分项占比用普通图表；纯数值用描述文本即可。",
  },
  {
    name: "onboarding-checklist",
    title: "Onboarding Checklist",
    description:
      "新手引导清单：圆环与计数随每项勾选更新，完成项划掉后折入可再次展开的已完成行，并自动推进到下一步。",
    type: "registry:ui",
    category: "进度",
    dependencies: ["lucide-react", "motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("onboarding-checklist"),
    whenToUse:
      "新账号或新工作区三到八步的一次性设置，步骤之间顺序宽松。顺序严格的表单流程用 stepper；带百分比的整体任务用 progress；单条引导提示用 toast 或 alert。",
  },
  {
    name: "avatar",
    title: "Avatar",
    description:
      "头像：照片下载完成前保持隐藏并在就绪后淡入，失败或未提供图片时回退为首字母，右下角可标在线或离线状态。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("avatar"),
    whenToUse:
      "展示单个人或实体的身份，重点在脸而不是名字。一次展示多人时用 avatar-group 或 presence-stack；头像上叠加载入、删除等操作时用 avatar-upload；纯文字身份直接用徽标。",
  },
  {
    name: "avatar-group",
    title: "Avatar Group",
    description:
      "头像组：按 68% 重叠叠放成员，超出上限折叠成 +N 计数，悬停或聚焦时头像轻轻抬升并浮出姓名。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/avatar"],
    files: ui("avatar-group"),
    whenToUse:
      "在有限宽度里展示一组成员，例如项目协作者或参与者。只需要一个身份时用 avatar；成员会实时加入、离开或显示正在输入时用 presence-stack；需要逐个选择成员时用 multi-select。",
  },
  {
    name: "badge",
    title: "Badge",
    description:
      "徽标：文本宽度变化时以弹簧展开，图标与文字交叉淡入；支持中性、强调、成功、警告与危险等色调、描边、圆点与小尺寸。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("badge"),
    whenToUse:
      "在标题、列表项或头像旁补充简短状态、计数或分类。需要点击筛选时用 chip-group；完整通知用 alert 或 toast；在线状态直接放在 avatar 的状态点上，不要重复成两个信号。",
  },
  {
    name: "kbd",
    title: "Kbd",
    description:
      "快捷键：按平台把修饰键映射为 ⌘ 或 Ctrl，可监听全局按键让键帽随按下与松开沉降；也支持自行传入键位。",
    type: "registry:ui",
    category: "头像",
    dependencies: [],
    registryDependencies: [],
    files: ui("kbd"),
    whenToUse:
      "展示一个或一组快捷键，例如命令面板入口或按钮旁的提示。需要用户录入自己的快捷键时用 shortcut-recorder；纯装饰性提示不必监听按键，保持静态即可。",
  },
  {
    name: "presence-stack",
    title: "Presence Stack",
    description:
      "在场堆叠：实时展示当前在这里的人，头像加入与离开时有弹性过渡，悬停滑出一条姓名标签，点击展开完整名单并标注在线、空闲与正在输入。",
    type: "registry:ui",
    category: "头像",
    dependencies: ["motion", "@radix-ui/react-popover"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("presence-stack"),
    whenToUse:
      "协作界面里展示「谁现在在这里」，人数会增减、状态会变化。静态成员名单用 avatar-group；只需要一个身份时用 avatar；需要从中选择某人时接上 onPersonSelect，把弹层当作轻量的在场菜单。",
  },
  {
    name: "card",
    title: "Card",
    description:
      "卡片：图片缓慢推近，状态词逐字滚动；在收起的详情上浮起一层，展开时卡片本身变形为阅读面板。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "@radix-ui/react-dialog", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
    files: ui("card"),
    whenToUse:
      "一组并列的内容缩略，需要点开看完整详情，例如文章、项目或相册条目。内容本身就是页面主体时不要把它包成卡片；只需要一个指标读数时用 metric-card；列表为空时用 empty-state。",
  },
  {
    name: "metric-card",
    title: "Metric Card",
    description:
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
      "仪表盘顶部的单个关键读数，数值会持续更新。一整排会不断刷新的读数用 metric-ticker；没有数据时用 empty-state 说明原因。",
  },
  {
    name: "empty-state",
    title: "Empty State",
    description:
      "空状态：图标落位后保持安静，标题与说明换文案时从下方升起，容器高度跟着弹簧过渡。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("empty-state"),
    whenToUse:
      "列表、搜索结果或面板没有内容时，用一句话说明原因并给出下一步动作。内容存在但指标为零时用 metric-card；加载中骨架用 skeleton。",
  },
  {
    name: "metric-ticker",
    title: "Metric Ticker",
    description:
      "指标带：一条会自动漂移的读数条，放不下时无缝循环或横向滚动；悬停、聚焦或点开时浮出折线与高低值。",
    type: "registry:ui",
    category: "卡片",
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["@uiora/motion-tokens"],
    files: ui("metric-ticker"),
    whenToUse:
      "一屏顶部的多条实时读数，宽度不够全部铺开，例如延迟、吞吐与错误率。只有一两个读数且位置固定时用 metric-card；读数不需要持续更新时用普通的文本列表。",
  },
];

export function getRegistryItem(name: string): RegistryItem | undefined {
  return registry.find((item) => item.name === name);
}

export const componentItems = registry.filter(
  (item) => item.type === "registry:ui",
);
