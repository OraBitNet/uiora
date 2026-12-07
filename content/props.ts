export interface PropRow {
  name: string;
  type: string;
  defaultValue?: string;
  description: string;
}

export const props: Record<string, PropRow[]> = {
  button: [
    {
      name: "variant",
      type: '"primary" | "secondary" | "ghost" | "danger"',
      defaultValue: '"primary"',
      description:
        "视觉权重。primary 使用前景色填充，secondary 与 danger 使用表面与描边，ghost 完全透明。",
    },
    {
      name: "size",
      type: '"sm" | "md" | "lg"',
      defaultValue: '"md"',
      description: "控件高度：36 / 44 / 50。触屏主操作优先用 lg。",
    },
    {
      name: "loading",
      type: "boolean",
      defaultValue: "false",
      description:
        "显示转圈并用 aria-busy / aria-disabled 标记，保留键盘焦点并阻止重复提交。",
    },
    {
      name: "asChild",
      type: "boolean",
      defaultValue: "false",
      description:
        "把样式与按压缩放交给唯一的子元素，用于链接或 Radix 触发器；此模式不渲染 loading 指示。",
    },
    {
      name: "...props",
      type: "ButtonHTMLAttributes",
      description: "其余属性透传给底层元素，包括 disabled 与 onClick。",
    },
  ],
  "action-button": [
    {
      name: "label",
      type: "string",
      description: "空闲状态的标签，同时作为可访问名称。",
    },
    {
      name: "onAction",
      type: "() => void | Promise<void>",
      description: "按下时执行。返回 Promise 时，pending 状态持续到 settle。",
    },
    {
      name: "pendingLabel",
      type: "string",
      defaultValue: '"Saving"',
      description: "执行中的标签。",
    },
    {
      name: "successLabel",
      type: "string",
      defaultValue: '"Saved"',
      description: "执行成功后的标签。",
    },
    {
      name: "resetAfterMs",
      type: "number",
      defaultValue: "2400",
      description: "成功后回到空闲的延迟。设为 0 时保留成功状态。",
    },
    {
      name: "onActionError",
      type: "(error: unknown) => void",
      description: "执行失败时调用，按钮回到空闲状态。",
    },
    {
      name: "...props",
      type: "ButtonHTMLAttributes",
      description: "其余属性透传给按钮，onClick 除外。",
    },
  ],
  "split-button": [
    {
      name: "label",
      type: "string",
      description: "主操作标签。标签变化时逐字形变。",
    },
    {
      name: "actions",
      type: "SplitButtonAction[]",
      description:
        "菜单项：{ label, onSelect?, disabled?, destructive?, icon? }。",
    },
    {
      name: "onClick",
      type: "() => void",
      description: "点击主操作时执行。",
    },
    {
      name: "icon",
      type: "ReactNode",
      description: "主操作左侧图标。不同图标之间会交叉淡入。",
    },
    {
      name: "variant",
      type: '"primary" | "secondary"',
      defaultValue: '"primary"',
      description: "两半的视觉权重。",
    },
    {
      name: "disabled",
      type: "boolean",
      description: "同时禁用主操作与菜单触发器。",
    },
  ],
  "button-group": [
    {
      name: "items",
      type: "ButtonGroupItem[]",
      description:
        "按顺序排列的分段：{ id, label, reserve?, icon?, iconOnly?, content?, onSelect?, href?, disabled? }。",
    },
    {
      name: "label",
      type: "string",
      description: "整组的可访问名称，例如“文档操作”。",
    },
    {
      name: "menu",
      type: "{ label: string; items: ...[] }",
      description:
        "在末尾追加一个下拉分段。label 是触发器的可访问名称，菜单项包含 id、label、icon、onSelect、href、disabled、destructive。",
    },
    {
      name: "variant",
      type: '"outline" | "solid"',
      defaultValue: '"outline"',
      description: "outline 使用表面与细边框；solid 使用前景色填充。",
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: '"md"',
      description: "对应小号与中号按钮高度。",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      defaultValue: '"horizontal"',
      description: "垂直排列时，上下方向键在分段之间移动。",
    },
    {
      name: "collapseLabels",
      type: "boolean",
      defaultValue: "true",
      description:
        "水平空间不足时，带图标的分段收起文字，只保留图标与可访问名称。",
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: "false",
      description: "禁用所有分段与菜单。",
    },
    {
      name: "className / style",
      type: "string / CSSProperties",
      description: "作用在整组外层的类名与内联样式。",
    },
  ],
  "floating-button-group": [
    {
      name: "items",
      type: "(FloatingButtonGroupItem | { type: \"separator\"; id?: string })[]",
      description:
        "按顺序排列的按钮：{ id, label, icon?, iconOnly?, onSelect?, disabled?, pressed?, shortcut?, reserveLabels? }，或一条分隔线。",
    },
    {
      name: "label",
      type: "string",
      description: "工具条的可访问名称，例如“画布操作”。",
    },
    {
      name: "variant",
      type: '"muted" | "floating"',
      defaultValue: '"muted"',
      description:
        "muted 安静地落在页面上；floating 抬起托盘，适合选区或画布工具条。",
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: '"md"',
      description: "按钮高度 30 或 36px，托盘内边距与圆角随之匹配。",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      defaultValue: '"horizontal"',
      description: "水平或垂直排列，方向键跟随方向。",
    },
    {
      name: "iconOnly",
      type: "boolean",
      defaultValue: "false",
      description: "所有带图标的项目只显示图标，标签进入 Tooltip。",
    },
    {
      name: "tooltipSide",
      type: '"top" | "bottom" | "left" | "right"',
      description: "Tooltip 的打开方向。默认行用 top，列用 right。",
    },
    {
      name: "onAction",
      type: "(id: string) => void",
      description: "在项目自身的 onSelect 之后调用，统一处理所有动作。",
    },
    {
      name: "className / style",
      type: "string / CSSProperties",
      description: "作用在托盘外层的类名与内联样式。",
    },
  ],
  "expanding-button-group": [
    {
      name: "items",
      type: "ExpandingButtonGroupItem[]",
      description:
        "动作列表：{ id, label, icon, onSelect?, doneLabel?, tone?, disabled? }。onSelect 可返回 false 或 Promise。",
    },
    {
      name: "label",
      type: "string",
      description: "工具条的可访问名称，例如“消息操作”。",
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: '"md"',
      description: "按钮高度 28 或 36px，图标 14 或 16px。",
    },
    {
      name: "defaultExpanded",
      type: "string | null",
      description:
        "静止时显示标签的动作 id。指针与焦点离开后回到这个动作。",
    },
    {
      name: "onAction",
      type: "(id: string) => void",
      description: "动作执行时调用，早于项目自身的 onSelect。",
    },
    {
      name: "confirmDuration",
      type: "number",
      defaultValue: "1400",
      description: "成功确认停留的毫秒数。",
    },
    {
      name: "className / style",
      type: "string / CSSProperties",
      description: "作用在工具条外层的类名与内联样式。",
    },
  ],
  "copy-button": [
    {
      name: "value",
      type: "string",
      description: "要复制的文本。",
    },
    {
      name: "label",
      type: "string",
      defaultValue: '"Copy"',
      description: "空闲标签，同时作为可访问名称。",
    },
    {
      name: "iconOnly",
      type: "boolean",
      defaultValue: "false",
      description: "隐藏文字，只显示图标。",
    },
    {
      name: "variant",
      type: '"outline" | "plain"',
      defaultValue: '"outline"',
      description: "带边框或不带边框。",
    },
    {
      name: "disabled",
      type: "boolean",
      description: "禁用按钮。",
    },
    {
      name: "onCopied",
      type: "() => void",
      description: "复制成功后调用。",
    },
    {
      name: "className",
      type: "string",
      description: "附加在按钮上的类名。",
    },
  ],
  "confirm-morph": [
    {
      name: "label",
      type: "ReactNode",
      description: "静止状态的标签，例如“删除项目”。",
    },
    {
      name: "icon",
      type: "ReactNode",
      description: "静止标签前的普通图标。",
    },
    {
      name: "prompt",
      type: "ReactNode",
      description: "确认时的问题，默认在标签后加问号。",
    },
    {
      name: "confirmLabel / cancelLabel",
      type: "string",
      defaultValue: '"Delete" / "Cancel"',
      description: "确认与取消按钮的文字。",
    },
    {
      name: "pendingLabel / doneLabel / errorLabel / retryLabel",
      type: "string",
      description: "执行中、成功、失败与重试时显示的文字。",
    },
    {
      name: "undoLabel / undoingLabel",
      type: "string",
      defaultValue: '"Undo" / "Restoring"',
      description: "Undo 与撤销执行中的文字。",
    },
    {
      name: "tone",
      type: '"danger" | "neutral"',
      defaultValue: '"danger"',
      description:
        "danger 用于破坏性动作；neutral 用于重要但可逆的动作。静止按钮始终中性。",
    },
    {
      name: "confirmMode",
      type: '"press" | "hold" | "countdown"',
      defaultValue: '"press"',
      description: "确认方式：直接按下、按住或倒计时。",
    },
    {
      name: "holdDuration / countdown",
      type: "number",
      defaultValue: "1000 / 3",
      description: "按住时长（毫秒）与倒计时秒数。",
    },
    {
      name: "onConfirm / onUndo / onCancel",
      type: "() => void | Promise<unknown>",
      description:
        "确认、撤销与取消回调。返回 Promise 时显示 pending 面；reject 显示错误与重试。",
    },
    {
      name: "state / defaultState / onStateChange",
      type: "ConfirmMorphState",
      description:
        "受控或非受控状态：idle、confirming、pending、done、error。",
    },
    {
      name: "confirmTimeout / resultTimeout",
      type: "number",
      defaultValue: "6000 / 5000",
      description:
        "未回答的确认与结果停留时间。悬停会暂停，设为 0 关闭。",
    },
    {
      name: "cancelOnOutsidePress / disabled",
      type: "boolean",
      defaultValue: "true / false",
      description: "点击外部是否取消确认，以及是否禁用静止按钮。",
    },
  ],
  "hold-to-confirm": [
    {
      name: "label",
      type: "string",
      description: "指令与动作，例如“按住删除项目”。",
    },
    {
      name: "onConfirm",
      type: "() => void",
      description: "按住完成时调用一次。",
    },
    {
      name: "confirmedLabel",
      type: "string",
      defaultValue: '"Done"',
      description: "完成后的标签。",
    },
    {
      name: "duration",
      type: "number",
      defaultValue: "1200",
      description: "按住时长（毫秒）。",
    },
    {
      name: "icon",
      type: "ReactNode",
      defaultValue: "<Trash2 />",
      description: "前置图标，完成后换成绘制的勾。",
    },
    {
      name: "tone",
      type: '"danger" | "neutral"',
      defaultValue: '"danger"',
      description: "填充颜色。",
    },
    {
      name: "confirmed",
      type: "boolean",
      description:
        "受控的完成状态。设回 false 可重置；不传时由组件自己维护。",
    },
    {
      name: "onHoldChange",
      type: "(holding: boolean) => void",
      description: "按住开始与结束时调用，可用于提示“继续按住”。",
    },
    {
      name: "...props",
      type: "ButtonHTMLAttributes",
      description: "其余属性透传给按钮，children 与 onClick 除外。",
    },
  ],
  "action-swap": [
    {
      name: "states",
      type: "ActionSwapState[]",
      description:
        "按顺序排列的状态：{ id, label, icon?, tone?, pendingLabel?, holdFor? }。至少两个。",
    },
    {
      name: "value / defaultValue",
      type: "string",
      description: "受控或非受控的当前状态 id，默认第一个。",
    },
    {
      name: "onValueChange",
      type: "(value: string, state: ActionSwapState) => void",
      description: "提交到新状态时调用。",
    },
    {
      name: "onAction",
      type: "(next, current) => void | PromiseLike<unknown>",
      description:
        "按下时执行。返回 Promise 时显示 working；reject 显示 failureLabel 并保持原状态。",
    },
    {
      name: "failureLabel",
      type: "string",
      defaultValue: '"Try again"',
      description: "失败后 1.8 秒内显示的标签。",
    },
    {
      name: "size",
      type: '"sm" | "md" | "lg"',
      defaultValue: '"md"',
      description: "高度与内边距。",
    },
    {
      name: "...props",
      type: "ButtonHTMLAttributes",
      description: "其余属性透传给按钮，children、onClick、onChange 与 value 除外。",
    },
  ],
  "icon-morph": [
    {
      name: "name",
      type: '"menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart"',
      description: "选择要渲染的双状态图标。",
    },
    {
      name: "state",
      type: "boolean",
      defaultValue: "false",
      description:
        "第二个状态：菜单到关闭、播放到暂停、加号或复制到勾、太阳到月亮、箭头转向、铃铛开启、爱心点亮。",
    },
    {
      name: "size",
      type: "number",
      defaultValue: "24",
      description: "渲染尺寸（px）。",
    },
    {
      name: "strokeWidth",
      type: "number",
      defaultValue: "1.75",
      description: "24 单位网格上的描边宽度。",
    },
    {
      name: "...props",
      type: "SVGProps<SVGSVGElement>",
      description: "其余属性透传给 svg。",
    },
  ],
  "swipe-actions": [
    {
      name: "SwipeActions label",
      type: "string",
      description: "必填，列表的可访问名称。",
    },
    {
      name: "SwipeActions children",
      type: "ReactNode",
      description:
        "必填，直接子元素是 SwipeActionsRow，按条目 id 设 key；移除一项时高度收拢。",
    },
    {
      name: "SwipeActions className",
      type: "string",
      description: "追加在外层表面上的类名。",
    },
    {
      name: "SwipeActionsRow label",
      type: "string",
      description: "必填，这一行「更多操作」按钮的名称，通常用条目标题。",
    },
    {
      name: "SwipeActionsRow leading",
      type: "SwipeAction[]",
      defaultValue: "[]",
      description: "左侧操作，右滑露出；整行滑动时第一个提交。",
    },
    {
      name: "SwipeActionsRow trailing",
      type: "SwipeAction[]",
      defaultValue: "[]",
      description: "右侧操作，左滑露出；整行滑动时最后一个提交。",
    },
    {
      name: "SwipeActionsRow fullSwipe",
      type: "boolean",
      defaultValue: "true",
      description: "允许长滑或快滑直接提交最外侧的操作。",
    },
    {
      name: "SwipeActionsRow children",
      type: "ReactNode",
      description: "必填，行内容，高度不小于 64。",
    },
    {
      name: "SwipeActionsRow className",
      type: "string",
      description: "追加在这一行上的类名。",
    },
    {
      name: "SwipeAction label / icon / onSelect",
      type: "string / ReactNode / () => void",
      description:
        "必填。露出操作与菜单共用同一份动作；移除条目就在 onSelect 里做，不要另建菜单。",
    },
    {
      name: "SwipeAction tone",
      type: '"neutral" | "accent" | "danger"',
      defaultValue: '"neutral"',
      description: "露出操作的填充。危险动作配一个说明结果的标签。",
    },
    {
      name: "SwipeAction keepRow",
      type: "boolean",
      description:
        "操作后弹回原位而不是滑走，用于「标记未读」这类不删除条目的动作。",
    },
  ],
  reactions: [
    {
      name: "options",
      type: "ReactionOption[]",
      description:
        "必填，面板提供的全部回应，例如 { id, label, icon }。icon 传 Lucide 组件而不是元素。",
    },
    {
      name: "value",
      type: "Reaction[]",
      description:
        "受控值，胶囊顺序与它一致；计数归零的回应会离开回应条。",
    },
    {
      name: "defaultValue",
      type: "Reaction[]",
      defaultValue: "[]",
      description: "非受控初值。",
    },
    {
      name: "onValueChange",
      type: "(next: Reaction[], change: { id: string; reacted: boolean }) => void",
      description: "返回下一份回应列表，以及产生这次变化的那一项。",
    },
    {
      name: "label",
      type: "string",
      defaultValue: '"Reactions"',
      description: "回应条的可访问名称。",
    },
    {
      name: "className",
      type: "string",
      description: "追加在根节点上的类名。",
    },
  ],
  input: [
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: '"md"',
      description: "控件高度：36 / 44。",
    },
    {
      name: "leading",
      type: "ReactNode",
      description: "输入框内部的装饰节点，通常是一个 16px 图标，不接收点击。",
    },
    {
      name: "trailing",
      type: "ReactNode",
      description: "输入框内部的后置节点，可以放可点击的清除按钮或单位。",
    },
    {
      name: "invalid",
      type: "boolean",
      defaultValue: "false",
      description: "把边框换成 danger，并设置 aria-invalid 供读屏器识别。",
    },
    {
      name: "containerClassName",
      type: "string",
      description: "作用在定位插槽的包裹层上。边框与焦点环属于 input 本身。",
    },
    {
      name: "...props",
      type: "InputHTMLAttributes",
      description: "其余属性透传给 <input>。type 默认为 text。",
    },
  ],
  switch: [
    {
      name: "label",
      type: "ReactNode",
      description: "可点击的标签文本。有 label 时控件被包进一行。",
    },
    {
      name: "description",
      type: "ReactNode",
      description: "标签下方的说明，解释打开之后发生什么。",
    },
    {
      name: "align",
      type: '"start" | "end"',
      defaultValue: '"start"',
      description: "标签相对开关的位置，end 用于设置列表里右对齐的开关。",
    },
    {
      name: "checked / onCheckedChange",
      type: "boolean / (checked: boolean) => void",
      description: "受控用法。不传时组件自己维护状态。",
    },
    {
      name: "disabled",
      type: "boolean",
      description: "禁用开关并降低不透明度。",
    },
  ],
  badge: [
    {
      name: "tone",
      type: '"neutral" | "accent" | "success" | "warning" | "danger"',
      defaultValue: '"neutral"',
      description:
        "accent 表示强调（New、推荐）；其余三种只表示状态，不能用来装饰。",
    },
    {
      name: "dot",
      type: "boolean",
      defaultValue: "false",
      description: "在文字前加一个继承当前语气色的小圆点。",
    },
  ],
  card: [
    {
      name: "Card / CardHeader / CardContent / CardFooter",
      type: "HTMLAttributes",
      description: "布局分区，全部透传 className 与其余属性。",
    },
    {
      name: "CardTitle",
      type: "HTMLAttributes<HTMLHeadingElement>",
      description: "渲染为 h3，字号 lg、字重 500。需要别的层级时改 asChild 或换标签。",
    },
  ],
  tabs: [
    {
      name: "value / defaultValue",
      type: "string",
      description: "当前选中的 tab。不传 value 时由组件内部维护。",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "切换时触发，参数是新值。",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      defaultValue: '"horizontal"',
      description: "方向键的切换方向。",
    },
    {
      name: "TabsTrigger value",
      type: "string",
      description: "必填，和对应 TabsContent 的 value 配对。",
    },
  ],
  select: [
    {
      name: "value / defaultValue",
      type: "string",
      description: "当前选中项的值。",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description: "选择变化时触发。",
    },
    {
      name: "SelectTrigger",
      type: "ReactNode",
      description: "触发器内部放 SelectValue，占位文案由 SelectValue 的 placeholder 提供。",
    },
    {
      name: "SelectItem value",
      type: "string",
      description: "必填。设为 disabled 时该项不可选但仍在列表里。",
    },
    {
      name: "SelectGroup / SelectLabel / SelectSeparator",
      type: "ReactNode",
      description: "长列表分组，分组标题不使用大写字母。",
    },
  ],
  dialog: [
    {
      name: "open / onOpenChange",
      type: "boolean / (open: boolean) => void",
      description: "受控用法。不传时由 DialogTrigger 打开。",
    },
    {
      name: "modal",
      type: "boolean",
      defaultValue: "true",
      description: "为 true 时锁定背景滚动并把焦点限制在浮层内。",
    },
    {
      name: "hideClose",
      type: "boolean",
      defaultValue: "false",
      description: "只放在 DialogContent 上，用于隐藏右上角关闭按钮。",
    },
    {
      name: "DialogTitle",
      type: "ReactNode",
      description: "必填。没有标题时读屏器无法朗读浮层用途。",
    },
    {
      name: "DialogDescription",
      type: "ReactNode",
      description: "建议填写，一句话说明会发生什么。",
    },
  ],
};
