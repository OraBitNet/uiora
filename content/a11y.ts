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
  "dropdown-menu": [
    "触发器是原生 button，Radix 提供 aria-haspopup、aria-expanded 与菜单项的 menuitem 角色。",
    "上下方向键与首尾跳转由 Radix 处理，字母输入可按名称定位；Escape 关闭并把焦点还给触发器。",
    "危险项用 destructive 标色，同时把标签写成会发生的具体结果；禁用项会被键盘跳过。",
    "高亮只做视觉提示，图标对读屏器隐藏，可访问名称始终来自 label。",
  ],
  "context-menu": [
    "目标是可聚焦区域，带 aria-haspopup、aria-expanded 与可读名称；Shift+F10 或菜单键打开。",
    "菜单是 role=\"menu\"，条目是 menuitem，打开后焦点进入第一个可用项，关闭后回到目标。",
    "checked 只显示勾选图标，不向读屏器暴露选中状态；需要时把状态写进标签文案。",
    "目标同时响应轻点，因此不要包住本身需要点击行为的控件。",
  ],
  "user-menu": [
    "触发器标注「Account menu, 姓名」并在显示状态时补充当前状态；带 aria-haspopup 与 aria-expanded。",
    "条目是 menuitem，主题与状态开关是带 aria-checked 的 menuitemradio 组，左右方向键在组内选择。",
    "上下方向键、首尾跳转与字母输入定位在菜单项之间移动；Escape 与 Tab 关闭并回到头像。",
    "异步退出时按下的条目设置 aria-busy，快捷键提示对读屏器隐藏；窄屏抽屉由遮罩、下滑或外部点击关闭。",
  ],
};
