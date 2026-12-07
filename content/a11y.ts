export const a11y: Record<string, string[]> = {
  button: [
    "图标按钮必须提供 aria-label，纯装饰图标加 aria-hidden。",
    "loading 期间保留键盘焦点，用 aria-disabled 标记不可用并阻止重复提交。",
    "一个界面只保留一个 primary，破坏性操作用 danger。",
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
