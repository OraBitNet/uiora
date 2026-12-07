export const a11y: Record<string, string[]> = {
  button: [
    "图标按钮必须提供 aria-label，纯装饰图标加 aria-hidden。",
    "loading 期间保留键盘焦点，用 aria-disabled 标记不可用并阻止重复提交。",
    "primary 表示页面主操作，一个界面只保留一个；破坏性操作用 danger。",
    "asChild 渲染为链接时，链接本身必须有可读文字或 aria-label。",
  ],
  "action-button": [
    "label 同时是可见标签与可访问名称，保持简短并说明动作结果。",
    "异步执行期间按钮保留焦点，用 aria-busy 标记；成功后标签在原位更新。",
    "失败时回到空闲状态，并调用 onActionError 让页面给出可读的失败说明。",
  ],
  "split-button": [
    "主操作与菜单触发器是两个可聚焦目标，菜单触发器需要可读名称。",
    "菜单支持上下方向键、Home/End 与 Escape，关闭后焦点回到触发器。",
    "主操作与菜单共用 disabled 状态，禁用时两者都不可操作。",
  ],
  "button-group": [
    "整组需要 label 作为可访问名称；每个分段都是独立 Tab 停点。",
    "水平组用左右方向键，垂直组用上下方向键，Home/End 跳到首尾。",
    "只显示图标的分段必须把标签移到 aria-label，不能只靠 tooltip。",
  ],
  "floating-button-group": [
    "label 是工具条的可访问名称；方向键跟随排列方向移动焦点。",
    "只显示图标的项目必须保留可读标签，Tooltip 只作为补充信息。",
    "pressed 状态用 aria-pressed 表达，不要只靠底色变化。",
  ],
  "expanding-button-group": [
    "label 始终是可访问名称，展开只是视觉变化，不改变读屏器名称。",
    "左右方向键与 Home/End 在动作之间移动，Enter/Space 执行。",
    "doneLabel 用于原位确认；不要让确认状态成为唯一的结果说明。",
  ],
  "copy-button": [
    "iconOnly 时必须提供 label，作为按钮的可访问名称。",
    "Copied 与失败文案要能被读屏器感知，不能只改变图标。",
    "复制必须由用户手势触发；失败时保留原文本，方便再次尝试。",
  ],
  "confirm-morph": [
    "打开确认时焦点进入 Confirm，Escape 取消并回到静止按钮。",
    "危险动作用 danger tone；结果面提供 Undo 时，Undo 必须可键盘触发。",
    "pending 与结果状态通过 aria-busy 与可读标签表达，不要只靠颜色。",
  ],
  "hold-to-confirm": [
    "键盘用户通过按住 Space 或 Enter 完成，提前松开回退。",
    "Tab 离开会取消按住；不要用这个组件替代需要阅读说明的确认。",
    "label 要同时说明指令与动作，例如“按住删除项目”。",
  ],
  "action-swap": [
    "Enter/Space 推进到下一个状态，新状态通过标签变化被读屏器感知。",
    "异步失败时显示 failureLabel 并保持原状态，避免界面假装成功。",
    "只用于会长期保留的状态切换；单次提交结果用 action-button。",
  ],
  "icon-morph": [
    "图标本身对读屏器隐藏，外层按钮负责 aria-label 与 aria-pressed。",
    "不要用形变作为唯一的状态提示，必须同时更新可访问名称或状态。",
    "reduced motion 下取消位移与旋转，只保留必要的淡入淡出。",
  ],
  "swipe-actions": [
    "列表是带 aria-label 的 ul，行是 li；每行都有同名的更多操作菜单，手势不是唯一入口。",
    "露出的操作按钮对读屏器隐藏且不在 Tab 顺序里；执行移除后焦点交给相邻行。",
    "Escape 收起打开的行；菜单内用方向键移动，Enter 或 Space 执行。",
  ],
  reactions: [
    "回应条是 role=\"group\"，每个胶囊是带 aria-pressed 的按钮，名称包含计数与“包含你”。",
    "计数变化由 role=\"status\" 播报；胶囊消失时焦点交接给相邻胶囊或加号。",
    "面板是 role=\"toolbar\"，方向键与 Home/End 移动，Escape 关闭并回到加号。",
  ],
  input: [
    "始终配一个可见的 label，并用 htmlFor 关联到输入框。",
    "错误状态设置 invalid，让组件输出 aria-invalid；错误文案需要与输入框关联。",
    "leading 槽位默认对读屏器隐藏，不要只靠图标表达字段含义。",
  ],
  switch: [
    "有 label 时控件会自动关联，点击标签也能切换。",
    "description 用一句话说明打开之后发生什么，并通过 aria-describedby 关联。",
    "切换立即生效；需要随表单一起提交时改用 checkbox。",
  ],
  badge: [
    "状态不能只靠颜色表达，必须同时有文字或形状。",
    "装饰性的 dot 对读屏器隐藏，不承载额外信息。",
    "不要用 badge 装饰标题或堆叠多个强调色。",
  ],
  card: [
    "CardTitle 默认渲染为 h3，页面标题层级需要按上下文调整。",
    "卡片本身不是交互元素；整卡可点击时，用链接或按钮包住主要内容。",
    "不要在卡片里再套卡片，也不要用卡片替代一条分割线就能解决的分组。",
  ],
  tabs: [
    "每个 TabsTrigger 的 value 必须与对应 TabsContent 配对。",
    "方向键由 Radix 处理，水平与垂直方向分别对应左右和上下键。",
    "标签文案保持简短，不要把整段说明放进 trigger。",
  ],
  select: [
    "SelectItem 必须提供 value；禁用项保留在列表里并标记 disabled。",
    "触发器需要可读的当前值，占位文案由 SelectValue 的 placeholder 提供。",
    "选项超过 5 个再用 Select；少量选项用 radio-group 让用户一眼看全。",
  ],
  dialog: [
    "DialogTitle 必填，否则读屏器无法朗读浮层用途。",
    "建议提供 DialogDescription，用一句话说明会发生什么。",
    "模态浮层会限制焦点并锁定背景滚动，关闭后焦点回到触发元素。",
  ],
};
