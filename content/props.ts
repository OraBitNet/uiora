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
      description: "控件高度：32 / 40 / 44。触屏主操作优先用 lg。",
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
  "dropdown-menu": [
    {
      name: "label",
      type: "string",
      description:
        "必填，触发器文字，同时作为可访问名称。标签变化时逐字形变，触发器宽度随之弹到新宽度。",
    },
    {
      name: "items",
      type: "DropdownItem[]",
      description:
        "必填，按顺序排列的菜单项：{ label, onSelect?, disabled?, icon?, destructive?, separatorBefore? }。label 同时作为 key，保持唯一。",
    },
    {
      name: "icon",
      type: "ReactNode",
      description: "触发器左侧的图标，对读屏器隐藏。",
    },
  ],
  "context-menu": [
    {
      name: "children",
      type: "ReactNode",
      description: "必填，被包裹的目标内容；目标本身会成为一个 Tab 停点。",
    },
    {
      name: "items",
      type: "ContextMenuItem[]",
      description:
        "必填，菜单项：{ id, label, icon?, onSelect?, disabled?, destructive?, checked? }。没有图标且 checked 为 true 时显示勾。",
    },
    {
      name: "label",
      type: "string",
      defaultValue: '"Context menu"',
      description: "目标与菜单共用的可访问名称，例如「文件操作」。",
    },
  ],
  "user-menu": [
    {
      name: "user",
      type: "UserMenuUser",
      description:
        "必填，{ name, email, plan?, avatarSrc?, avatarSrcSet? }。没有头像时回退到首字母；plan 显示为小号强调标记。",
    },
    {
      name: "items",
      type: "UserMenuItem[]",
      defaultValue: "[]",
      description:
        "账户入口：{ label, icon?, keys?, onSelect? }，保持三到四项。keys 显示快捷键提示。",
    },
    {
      name: "showName",
      type: "boolean",
      defaultValue: "false",
      description: "640px 以上在头像旁显示姓名与箭头；手机上只显示头像。",
    },
    {
      name: "theme / defaultTheme",
      type: '"light" | "dark" | "system"',
      defaultValue: '"system"',
      description: "受控或非受控的主题偏好。",
    },
    {
      name: "onThemeChange",
      type: "(theme: ThemePreference) => void",
      description:
        "只报告选择，应用到页面由业务决定；菜单保持打开。",
    },
    {
      name: "showTheme",
      type: "boolean",
      defaultValue: "true",
      description: "显示浅色、深色与跟随系统三选一的内联开关。",
    },
    {
      name: "status / defaultStatus",
      type: '"available" | "busy" | "away"',
      defaultValue: '"available"',
      description:
        "在线状态。传入 status 或 onStatusChange 时显示状态点与内联状态开关。",
    },
    {
      name: "onStatusChange",
      type: "(status: UserStatus) => void",
      description: "选择状态时调用，菜单保持打开。",
    },
    {
      name: "onSignOut",
      type: "() => void | Promise<unknown>",
      description:
        "退出登录。返回 Promise 时菜单保持打开，条目显示转圈，settle 后关闭。",
    },
    {
      name: "signOutKeys",
      type: "string[]",
      description: "退出登录条目上的快捷键提示。",
    },
    {
      name: "open / defaultOpen / onOpenChange",
      type: "boolean / boolean / (open: boolean) => void",
      defaultValue: "false",
      description: "受控或非受控的打开状态；初始打开时不会抢焦点。",
    },
    {
      name: "align",
      type: '"start" | "center" | "end"',
      defaultValue: '"end"',
      description: "桌面面板相对触发器的对齐方式。",
    },
    {
      name: "portal",
      type: "boolean",
      defaultValue: "true",
      description:
        "桌面面板渲染到 body。传 false 时留在触发器包裹层内，适合受限预览；移动端抽屉始终使用 body。",
    },
    {
      name: "ref",
      type: "Ref<HTMLButtonElement>",
      description: "转发到触发器按钮，用于关闭后把焦点交还。",
    },
    {
      name: "className",
      type: "string",
      description: "追加在触发器上的类名。",
    },
    {
      name: "PresenceDot status",
      type: '"available" | "busy" | "away" | "offline"',
      description:
        "独立导出的状态点，可用于其他位置的头像。每个状态同时有形状与颜色。",
    },
  ],
  input: [
    {
      name: "label",
      type: "string",
      description: "必填，可见标签，通过 htmlFor 与输入框关联。",
    },
    {
      name: "description",
      type: "string",
      description:
        "字段下方的说明，通过 aria-describedby 关联；文案里的数字会按增减方向滚动。",
    },
    {
      name: "error",
      type: "string",
      description:
        "错误文案，设置 aria-invalid 并以 role=\"alert\" 的行展示；为空时不占高度。",
    },
    {
      name: "...props",
      type: "InputHTMLAttributes<HTMLInputElement>",
      description:
        "其余属性透传给原生 input，包括 ref、type、value、onChange、placeholder 与 disabled。",
    },
  ],
  textarea: [
    {
      name: "label",
      type: "string",
      description: "必填，可见标签，通过 htmlFor 与多行输入框关联。",
    },
    {
      name: "description",
      type: "string",
      description:
        "字段下方的说明，通过 aria-describedby 关联，适合放实时字数；其中的数字会滚动更新。",
    },
    {
      name: "error",
      type: "string",
      description:
        "错误文案，设置 aria-invalid 并以 role=\"alert\" 的行展示。",
    },
    {
      name: "...props",
      type: "TextareaHTMLAttributes<HTMLTextAreaElement>",
      description:
        "其余属性透传给原生 textarea，包括 ref、rows、value、onChange 与 maxLength。",
    },
  ],
  "password-field": [
    {
      name: "label",
      type: "string",
      description: "必填，可见标签，通过 htmlFor 与输入框关联。",
    },
    {
      name: "description",
      type: "string",
      description: "字段下方的说明，通过 aria-describedby 关联。",
    },
    {
      name: "messages",
      type: "Partial<{ showPassword: string; hidePassword: string }>",
      defaultValue: '{ showPassword: "Show password", hidePassword: "Hide password" }',
      description:
        "显示与隐藏切换按钮的名称，用于翻译或改写；只传需要覆盖的字段。",
    },
    {
      name: "...props",
      type: 'Omit<InputHTMLAttributes<HTMLInputElement>, "type">',
      description:
        "其余属性透传给输入框，包括 ref、value、onChange、name 与 autoComplete。密码框的 type 由组件自己维护。",
    },
  ],
  "password-strength": [
    {
      name: "label",
      type: "string",
      description: "必填，可见标签，通过 htmlFor 与输入框关联。",
    },
    {
      name: "value / defaultValue",
      type: "string",
      description: "受控值或非受控初值，默认空字符串。",
    },
    {
      name: "onValueChange",
      type: "(value: string, strength: PasswordStrengthResult) => void",
      description:
        "每次变化时调用，同时给出 { level, label, met } 评分，可用 level 控制提交按钮是否可用。",
    },
    {
      name: "rules",
      type: "PasswordRule[]",
      defaultValue: "defaultPasswordRules",
      description:
        "规则清单：{ id, label, test, remaining? }。强度是已满足规则在四段上的比例。",
    },
    {
      name: "error",
      type: "string",
      description:
        "错误文案，设置 aria-invalid，并在每次出现新错误时让字段抖动一次。",
    },
    {
      name: "revealed / onRevealedChange",
      type: "boolean / (revealed: boolean) => void",
      description: "受控的显示状态与变更回调。",
    },
    {
      name: "messages",
      type: "PasswordStrengthMessagesInput",
      defaultValue: "defaultPasswordStrengthMessages",
      description:
        "全部内置文案：levels 的五个强度词、showPassword、meterLabel、noPassword、rulesLabel、ruleMet、ruleNotMet、remainingPrefix / remainingSuffix 与 summary。只传需要修改的部分。",
    },
    {
      name: "shortLength",
      type: "number",
      defaultValue: "8",
      description: "少于此长度时强度计停在第一段并显示“太短”。",
    },
    {
      name: "countCharacters",
      type: "(password: string) => number",
      defaultValue: "countCodePoints",
      description:
        "shortLength 的计数方式，默认按码点计数，让一个 emoji 只算一个字符。",
    },
    {
      name: "...props",
      type: 'Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "children">',
      description:
        "其余属性透传给输入框，包括 ref、name、autoComplete 与 disabled。",
    },
    {
      name: "具名导出",
      type: "estimateStrength / defaultPasswordRules / createPasswordRules",
      description:
        "另提供在服务端或表单外复用的评分函数、默认规则与自定义长度规则的工厂函数。",
    },
  ],
  "search-field": [
    {
      name: "label",
      type: "string",
      description: "必填，可见标签，通过 htmlFor 与搜索框关联。",
    },
    {
      name: "value",
      type: "string",
      description: "必填，当前搜索词。组件始终受控。",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      description:
        "每次输入与清空时调用；清空会传入空字符串并把焦点交还输入框。",
    },
    {
      name: "...props",
      type: 'Omit<InputHTMLAttributes<HTMLInputElement>, "type">',
      description:
        "其余属性透传给输入框，包括 ref、placeholder、name 与 disabled。",
    },
  ],
  "expanding-search": [
    {
      name: "label",
      type: "string",
      description:
        "必填，同时命名图标按钮、输入框与结果列表，例如“搜索项目与文档”。",
    },
    {
      name: "items",
      type: "ExpandingSearchItem[]",
      description:
        "必填，可搜索条目：{ id, title, meta?, group?, icon?, keywords? }。按标题与关键词在本地过滤。",
    },
    {
      name: "suggestions",
      type: "ExpandingSearchItem[]",
      defaultValue: "[]",
      description: "尚未输入时展示的建议，例如最近访问。",
    },
    {
      name: "suggestionsLabel",
      type: "string",
      defaultValue: '"Recent"',
      description: "建议分组的标题。",
    },
    {
      name: "placeholder",
      type: "string",
      description: "输入框占位文案，默认使用 label。",
    },
    {
      name: "onSelect",
      type: "(item: ExpandingSearchItem) => void",
      description: "选中结果时调用，随后搜索框收回图标。",
    },
    {
      name: "onExpandedChange",
      type: "(expanded: boolean) => void",
      description: "展开与收回时调用。",
    },
    {
      name: "expandedWidth",
      type: "number",
      defaultValue: "360",
      description: "展开后的最大宽度，不会超过容器。",
    },
    {
      name: "maxResults",
      type: "number",
      defaultValue: "6",
      description: "最多展示的结果数量。",
    },
    {
      name: "anchor",
      type: '"start" | "center" | "end"',
      defaultValue: '"end"',
      description:
        "图标停靠的位置，输入框向另一侧生长；居中时两侧同时展开。",
    },
    {
      name: "emptyHint",
      type: "string",
      defaultValue: '"Try a shorter word or check the spelling."',
      description: "无结果时的提示文案。",
    },
    {
      name: "className",
      type: "string",
      description: "追加在根节点上的类名。",
    },
  ],
  "inline-edit": [
    {
      name: "value",
      type: "string",
      description: "必填，已保存的值；非编辑状态下外部传入的新值会替换当前文本。",
    },
    {
      name: "onSave",
      type: "(next: string) => void | Promise<unknown>",
      description:
        "必填，保存新值。返回 Promise 时展示保存中，reject 时回滚并允许重试。",
    },
    {
      name: "label",
      type: "string",
      description: "必填，可访问名称，例如“项目名称”。",
    },
    {
      name: "validate",
      type: "(next: string) => string | null | undefined",
      description: "返回错误文案时阻止保存，并把错误挂在字段上。",
    },
    {
      name: "placeholder",
      type: "string",
      defaultValue: '""',
      description: "值为空时显示的占位文案。",
    },
    {
      name: "multiline",
      type: "boolean",
      defaultValue: "false",
      description:
        "换行并随内容增高；Enter 仍然保存，Shift+Enter 插入换行。",
    },
    {
      name: "variant",
      type: '"title" | "body"',
      defaultValue: '"title"',
      description: "字号风格：title 用于名称与标题，body 用于描述。",
    },
    {
      name: "as",
      type: '"span" | "p" | "h1" | "h2" | "h3"',
      defaultValue: '"span"',
      description: "承载文本的元素，让标题在页面结构里仍然是标题。",
    },
    {
      name: "className",
      type: "string",
      description: "追加在根节点上的类名。",
    },
  ],
};
