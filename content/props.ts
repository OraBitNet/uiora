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
      description: "视觉权重。一个界面只保留一个 primary。",
    },
    {
      name: "size",
      type: '"sm" | "md" | "lg"',
      defaultValue: '"md"',
      description: "控件高度：36 / 44 / 50。手机上的主操作不要用 sm。",
    },
    {
      name: "loading",
      type: "boolean",
      defaultValue: "false",
      description: "显示转圈、禁用交互并设置 aria-busy，用于等待中的提交。",
    },
    {
      name: "asChild",
      type: "boolean",
      defaultValue: "false",
      description: "把样式交给唯一的子元素渲染，常用于链接或 Dialog 触发器。",
    },
    {
      name: "...props",
      type: "ButtonHTMLAttributes",
      description: "其余属性透传给 <button>，包括 disabled 与 onClick。",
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
