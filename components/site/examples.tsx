"use client";

import * as React from "react";
import {
  Archive,
  Check,
  Forward,
  Heart,
  Link2,
  Mail,
  MailOpen,
  PartyPopper,
  Play,
  Redo2,
  Reply,
  ReplyAll,
  Search,
  Share2,
  ThumbsUp,
  Trash2,
  Undo2,
} from "lucide-react";

import { Button } from "@/registry/uiora/button/button";
import { ActionButton } from "@/registry/uiora/action-button/action-button";
import { SplitButton } from "@/registry/uiora/split-button/split-button";
import { ButtonGroup } from "@/registry/uiora/button-group/button-group";
import { FloatingButtonGroup } from "@/registry/uiora/floating-button-group/floating-button-group";
import { ExpandingButtonGroup } from "@/registry/uiora/expanding-button-group/expanding-button-group";
import { CopyButton } from "@/registry/uiora/copy-button/copy-button";
import { ConfirmMorph } from "@/registry/uiora/confirm-morph/confirm-morph";
import { HoldToConfirm } from "@/registry/uiora/hold-to-confirm/hold-to-confirm";
import { ActionSwap } from "@/registry/uiora/action-swap/action-swap";
import { IconMorph } from "@/registry/uiora/icon-morph/icon-morph";
import {
  SwipeActions,
  SwipeActionsRow,
} from "@/registry/uiora/swipe-actions/swipe-actions";
import { Reactions } from "@/registry/uiora/reactions/reactions";
import { Input } from "@/registry/uiora/input/input";
import { Switch } from "@/registry/uiora/switch/switch";
import { Badge } from "@/registry/uiora/badge/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/uiora/card/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/uiora/tabs/tabs";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/registry/uiora/select/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/uiora/dialog/dialog";

import { CodeBlock } from "./code-block";
import { Preview } from "./preview";

interface Example {
  title: string;
  node: React.ReactNode;
  code: string;
  block?: boolean;
}

const buttonVariantsCode = `<div className="s-row">
  <Button>保存更改</Button>
  <Button variant="secondary">预览</Button>
  <Button variant="ghost">取消</Button>
  <Button variant="danger">删除</Button>
</div>`;

const buttonStatesCode = `<Button size="sm" variant="secondary">小</Button>
<Button variant="secondary">中</Button>
<Button size="lg" variant="secondary">大</Button>
<Button loading>保存中</Button>
<Button disabled>不可用</Button>`;

const buttonMorphCode = `<Button variant="secondary" onClick={save}>
  {saved ? "已保存" : "保存草稿"}
</Button>`;

const buttonLinkCode = `<Button asChild>
  <a href="#button">查看组件</a>
</Button>`;

const actionButtonCode = `<ActionButton
  label="发布版本"
  pendingLabel="发布中"
  successLabel="已发布"
  onAction={publish}
/>`;

const splitButtonCode = `<SplitButton
  label="合并"
  actions={actions}
  onClick={merge}
/>`;

const buttonGroupCode = `<ButtonGroup
  label="邮件操作"
  items={items}
  menu={menu}
/>`;

const floatingButtonGroupCode = `<FloatingButtonGroup
  label="画布操作"
  items={items}
  variant="floating"
/>`;

const expandingButtonGroupCode = `<ExpandingButtonGroup
  label="消息操作"
  items={items}
/>`;

const copyButtonCode = `<CopyButton value="npm i uiora" />
<CopyButton value="https://uiora.dev" label="复制链接" iconOnly />`;

const confirmMorphCode = `<ConfirmMorph
  label="删除项目"
  prompt="删除这个项目？"
  onConfirm={remove}
  onUndo={restore}
/>`;

const holdToConfirmCode = `<HoldToConfirm label="按住撤销访问" onConfirm={revoke} />`;

const actionSwapCode = `<ActionSwap states={states} />`;

const iconMorphCode = `<IconMorph name="menu" state={on} size={20} />`;

const swipeActionsCode = `<SwipeActions label="收件箱">
  {messages.map((message) => (
    <SwipeActionsRow
      key={message.id}
      label={message.subject}
      leading={[
        {
          label: "未读",
          icon: <MailOpen size={18} />,
          tone: "accent",
          keepRow: true,
          onSelect: markUnread,
        },
      ]}
      trailing={[
        {
          label: "归档",
          icon: <Archive size={18} />,
          tone: "danger",
          onSelect: () => archive(message.id),
        },
      ]}
    >
      <div className="s-swipe-row">
        <span className="s-swipe-title">{message.subject}</span>
        <span className="s-swipe-preview">{message.preview}</span>
      </div>
    </SwipeActionsRow>
  ))}
</SwipeActions>`;

const reactionsCode = `<Reactions
  options={options}
  value={value}
  onValueChange={setValue}
/>`;

const splitActions = [
  { label: "压缩合并", onSelect: () => {} },
  { label: "变基合并", onSelect: () => {} },
  { label: "创建合并提交", onSelect: () => {} },
];

const groupItems = [
  { id: "reply", label: "回复", icon: <Reply size={15} />, onSelect: () => {} },
  {
    id: "reply-all",
    label: "全部回复",
    icon: <ReplyAll size={15} />,
    onSelect: () => {},
  },
  {
    id: "forward",
    label: "转发",
    icon: <Forward size={15} />,
    onSelect: () => {},
  },
];

const groupMenu = {
  label: "更多操作",
  items: [
    { id: "archive", label: "归档" },
    { id: "delete", label: "删除", destructive: true },
  ],
};

const floatingItems = [
  { id: "undo", label: "撤销", icon: <Undo2 size={16} />, iconOnly: true },
  { id: "redo", label: "重做", icon: <Redo2 size={16} />, iconOnly: true },
  { type: "separator" as const, id: "cluster" },
  { id: "share", label: "分享", icon: <Share2 size={16} />, iconOnly: true },
  {
    id: "present",
    label: "演示",
    icon: <Play size={16} />,
    iconOnly: true,
    pressed: true,
  },
];

const expandingItems = [
  {
    id: "archive",
    label: "归档",
    icon: <Archive size={15} />,
    doneLabel: "已归档",
    onSelect: async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    },
  },
  {
    id: "copy",
    label: "复制链接",
    icon: <Link2 size={15} />,
    doneLabel: "已复制",
    onSelect: () => true,
  },
  {
    id: "delete",
    label: "删除",
    icon: <Trash2 size={15} />,
    tone: "danger" as const,
  },
];

const swapStates = [
  { id: "idle", label: "关注", icon: <Heart size={14} /> },
  {
    id: "following",
    label: "已关注",
    icon: <Check size={14} />,
    tone: "accent" as const,
  },
];

const morphIcons = [
  { name: "menu", label: "菜单" },
  { name: "play", label: "播放" },
  { name: "plus", label: "添加" },
  { name: "copy", label: "复制" },
  { name: "theme", label: "主题" },
  { name: "chevron", label: "展开" },
  { name: "bell", label: "通知" },
  { name: "heart", label: "喜欢" },
] as const;

function MorphButtonDemo() {
  const [saved, setSaved] = React.useState(false);

  return (
    <Button
      variant="secondary"
      onClick={() => {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 1800);
      }}
    >
      {saved ? "已保存" : "保存草稿"}
    </Button>
  );
}

function IconMorphDemo() {
  const [states, setStates] = React.useState<Record<string, boolean>>({});

  return (
    <div className="s-row">
      {morphIcons.map((item) => (
        <button
          key={item.name}
          type="button"
          className="s-icon-button"
          aria-label={item.label}
          aria-pressed={states[item.name] ?? false}
          onClick={() =>
            setStates((current) => ({
              ...current,
              [item.name]: !current[item.name],
            }))
          }
        >
          <IconMorph name={item.name} state={states[item.name] ?? false} />
        </button>
      ))}
    </div>
  );
}

const inboxMessages = [
  {
    id: "review",
    subject: "设计评审改到下周二",
    preview: "两处间距需要再对齐，其余部分可以直接进入实现。",
  },
  {
    id: "registry",
    subject: "registry 校验通过",
    preview: "typecheck、lint 与安装冒烟全部通过。",
  },
  {
    id: "motion",
    subject: "动效 token 已合入",
    preview: "duration 与 ease 现在覆盖全部按钮族组件。",
  },
];

function SwipeActionsDemo() {
  const [messages, setMessages] = React.useState(inboxMessages);

  return (
    <div style={{ width: "100%", maxWidth: 480 }}>
      <SwipeActions label="收件箱">
        {messages.map((message) => (
          <SwipeActionsRow
            key={message.id}
            label={message.subject}
            leading={[
              {
                label: "未读",
                icon: <MailOpen size={18} strokeWidth={1.75} />,
                tone: "accent",
                keepRow: true,
                onSelect: () => {},
              },
            ]}
            trailing={[
              {
                label: "归档",
                icon: <Archive size={18} strokeWidth={1.75} />,
                tone: "danger",
                onSelect: () =>
                  setMessages((all) =>
                    all.filter((item) => item.id !== message.id),
                  ),
              },
            ]}
          >
            <div className="s-swipe-row">
              <span className="s-swipe-title">{message.subject}</span>
              <span className="s-swipe-preview">{message.preview}</span>
            </div>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
    </div>
  );
}

const reactionOptions = [
  { id: "helpful", label: "有帮助", icon: ThumbsUp },
  { id: "love", label: "喜欢", icon: Heart },
  { id: "celebrate", label: "庆祝", icon: PartyPopper },
];

const initialReactions = [
  { id: "helpful", count: 4, reacted: false },
  { id: "love", count: 2, reacted: true },
];

function ReactionsDemo() {
  const [value, setValue] = React.useState(initialReactions);

  return (
    <Reactions options={reactionOptions} value={value} onValueChange={setValue} />
  );
}

const EXAMPLES: Record<string, Example[]> = {
  button: [
    {
      title: "变体",
      code: buttonVariantsCode,
      node: (
        <div className="s-row">
          <Button>保存更改</Button>
          <Button variant="secondary">预览</Button>
          <Button variant="ghost">取消</Button>
          <Button variant="danger">删除</Button>
        </div>
      ),
    },
    {
      title: "尺寸与状态",
      code: buttonStatesCode,
      node: (
        <div className="s-row">
          <Button size="sm" variant="secondary">
            小
          </Button>
          <Button variant="secondary">中</Button>
          <Button size="lg" variant="secondary">
            大
          </Button>
          <Button loading>保存中</Button>
          <Button disabled>不可用</Button>
        </div>
      ),
    },
    {
      title: "标签形变",
      code: buttonMorphCode,
      node: <MorphButtonDemo />,
    },
    {
      title: "作为链接",
      code: buttonLinkCode,
      node: (
        <Button asChild>
          <a href="#button">查看组件</a>
        </Button>
      ),
    },
  ],

  "action-button": [
    {
      title: "异步动作",
      code: actionButtonCode,
      node: (
        <ActionButton
          label="发布版本"
          pendingLabel="发布中"
          successLabel="已发布"
          onAction={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900));
          }}
        />
      ),
    },
  ],

  "split-button": [
    {
      title: "主操作与变体",
      code: splitButtonCode,
      node: (
        <SplitButton
          label="合并"
          actions={splitActions}
          onClick={() => {}}
        />
      ),
    },
  ],

  "button-group": [
    {
      title: "相关动作",
      code: buttonGroupCode,
      node: (
        <ButtonGroup
          label="邮件操作"
          items={groupItems}
          menu={groupMenu}
        />
      ),
    },
  ],

  "floating-button-group": [
    {
      title: "浮动工具条",
      code: floatingButtonGroupCode,
      node: (
        <FloatingButtonGroup
          label="画布操作"
          items={floatingItems}
          variant="floating"
        />
      ),
    },
  ],

  "expanding-button-group": [
    {
      title: "紧凑操作条",
      code: expandingButtonGroupCode,
      node: (
        <ExpandingButtonGroup label="消息操作" items={expandingItems} />
      ),
    },
  ],

  "copy-button": [
    {
      title: "复制并在原位确认",
      code: copyButtonCode,
      node: (
        <div className="s-row">
          <CopyButton value="npm i uiora" />
          <CopyButton value="https://uiora.dev" label="复制链接" iconOnly />
        </div>
      ),
    },
  ],

  "confirm-morph": [
    {
      title: "删除并提供撤销",
      code: confirmMorphCode,
      node: (
        <ConfirmMorph
          label="删除项目"
          prompt="删除这个项目？"
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 800));
          }}
          onUndo={async () => {
            await new Promise((resolve) => setTimeout(resolve, 600));
          }}
        />
      ),
    },
  ],

  "hold-to-confirm": [
    {
      title: "按住确认",
      code: holdToConfirmCode,
      node: (
        <HoldToConfirm label="按住撤销访问" onConfirm={() => {}} />
      ),
    },
  ],

  "action-swap": [
    {
      title: "长期状态切换",
      code: actionSwapCode,
      node: <ActionSwap states={swapStates} />,
    },
  ],

  "icon-morph": [
    {
      title: "八个双状态图标",
      code: iconMorphCode,
      node: <IconMorphDemo />,
    },
  ],

  "swipe-actions": [
    {
      title: "滑动露出操作",
      code: swipeActionsCode,
      node: <SwipeActionsDemo />,
    },
  ],

  reactions: [
    {
      title: "带计数的回应",
      code: reactionsCode,
      node: <ReactionsDemo />,
    },
  ],

  input: [
    {
      title: "前置图标与错误态",
      code: `<div className="s-stack-tight" style={{ width: "100%", maxWidth: 320 }}>
  <Input
    aria-label="搜索组件"
    placeholder="搜索组件"
    leading={<Search size={16} strokeWidth={1.75} />}
  />
  <Input
    type="email"
    aria-label="邮箱"
    defaultValue="hello@"
    invalid
    leading={<Mail size={16} strokeWidth={1.75} />}
  />
</div>`,
      node: (
        <div
          className="s-stack-tight"
          style={{ width: "100%", maxWidth: 320 }}
        >
          <Input
            aria-label="搜索组件"
            placeholder="搜索组件"
            leading={<Search size={16} strokeWidth={1.75} />}
          />
          <Input
            type="email"
            aria-label="邮箱"
            defaultValue="hello@"
            invalid
            leading={<Mail size={16} strokeWidth={1.75} />}
          />
        </div>
      ),
    },
  ],

  switch: [
    {
      title: "带说明的设置项",
      code: `<div className="s-stack-tight">
  <Switch
    defaultChecked
    label="每周摘要"
    description="每周一上午把使用数据发到邮箱。"
  />
  <Switch
    label="产品更新"
    description="只在有重要版本时通知。"
  />
</div>`,
      node: (
        <div className="s-stack-tight">
          <Switch
            defaultChecked
            label="每周摘要"
            description="每周一上午把使用数据发到邮箱。"
          />
          <Switch
            label="产品更新"
            description="只在有重要版本时通知。"
          />
        </div>
      ),
    },
  ],

  badge: [
    {
      title: "语气",
      code: `<div className="s-row">
  <Badge>草稿</Badge>
  <Badge tone="accent" dot>New</Badge>
  <Badge tone="success" dot>运行中</Badge>
  <Badge tone="warning" dot>需要复核</Badge>
  <Badge tone="danger" dot>失败</Badge>
</div>`,
      node: (
        <div className="s-row">
          <Badge>草稿</Badge>
          <Badge tone="accent" dot>
            New
          </Badge>
          <Badge tone="success" dot>
            运行中
          </Badge>
          <Badge tone="warning" dot>
            需要复核
          </Badge>
          <Badge tone="danger" dot>
            失败
          </Badge>
        </div>
      ),
    },
  ],

  card: [
    {
      title: "基础卡片",
      code: `<Card style={{ maxWidth: 380 }}>
  <CardHeader>
    <CardTitle>团队套餐</CardTitle>
    <CardDescription>最多 20 名成员，包含审计日志与 90 天历史。</CardDescription>
  </CardHeader>
  <CardContent>
    <p>当前成员 12 人，本周期已用 64%。</p>
  </CardContent>
  <CardFooter>
    <Button size="sm">升级</Button>
    <Button size="sm" variant="ghost">查看对比</Button>
  </CardFooter>
</Card>`,
      node: (
        <Card style={{ maxWidth: 380 }}>
          <CardHeader>
            <CardTitle>团队套餐</CardTitle>
            <CardDescription>
              最多 20 名成员，包含审计日志与 90 天历史。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>当前成员 12 人，本周期已用 64%。</p>
          </CardContent>
          <CardFooter>
            <Button size="sm">升级</Button>
            <Button size="sm" variant="ghost">
              查看对比
            </Button>
          </CardFooter>
        </Card>
      ),
      block: true,
    },
  ],

  tabs: [
    {
      title: "并列面板",
      code: `<Tabs defaultValue="usage">
  <TabsList>
    <TabsTrigger value="usage">用量</TabsTrigger>
    <TabsTrigger value="billing">账单</TabsTrigger>
    <TabsTrigger value="keys">密钥</TabsTrigger>
  </TabsList>
  <TabsContent value="usage">过去 30 天共调用 128,400 次。</TabsContent>
  <TabsContent value="billing">下期账单 2 月 1 日生成。</TabsContent>
  <TabsContent value="keys">当前有 3 个活跃密钥。</TabsContent>
</Tabs>`,
      node: (
        <Tabs defaultValue="usage" style={{ width: "100%" }}>
          <TabsList>
            <TabsTrigger value="usage">用量</TabsTrigger>
            <TabsTrigger value="billing">账单</TabsTrigger>
            <TabsTrigger value="keys">密钥</TabsTrigger>
          </TabsList>
          <TabsContent value="usage">过去 30 天共调用 128,400 次。</TabsContent>
          <TabsContent value="billing">下期账单 2 月 1 日生成。</TabsContent>
          <TabsContent value="keys">当前有 3 个活跃密钥。</TabsContent>
        </Tabs>
      ),
      block: true,
    },
  ],

  select: [
    {
      title: "分组与禁用",
      code: `<div style={{ width: "100%", maxWidth: 280 }}>
  <Select defaultValue="pro">
    <SelectTrigger aria-label="套餐">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <SelectLabel>个人</SelectLabel>
        <SelectItem value="free">Free</SelectItem>
        <SelectItem value="pro">Pro</SelectItem>
      </SelectGroup>
      <SelectSeparator />
      <SelectGroup>
        <SelectLabel>团队</SelectLabel>
        <SelectItem value="team">Team</SelectItem>
        <SelectItem value="enterprise" disabled>Enterprise</SelectItem>
      </SelectGroup>
    </SelectContent>
  </Select>
</div>`,
      node: (
        <div style={{ width: "100%", maxWidth: 280 }}>
          <Select defaultValue="pro">
            <SelectTrigger aria-label="套餐">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>个人</SelectLabel>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="pro">Pro</SelectItem>
              </SelectGroup>
              <SelectSeparator />
              <SelectGroup>
                <SelectLabel>团队</SelectLabel>
                <SelectItem value="team">Team</SelectItem>
                <SelectItem value="enterprise" disabled>
                  Enterprise
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      ),
    },
  ],

  dialog: [
    {
      title: "确认型浮层",
      code: `<Dialog>
  <DialogTrigger asChild>
    <Button variant="secondary">归档项目</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>归档这个项目？</DialogTitle>
      <DialogDescription>
        归档后成员只能查看，不能再提交。可以随时恢复。
      </DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose asChild>
        <Button variant="ghost">取消</Button>
      </DialogClose>
      <DialogClose asChild>
        <Button variant="danger">归档</Button>
      </DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>`,
      node: (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">归档项目</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>归档这个项目？</DialogTitle>
              <DialogDescription>
                归档后成员只能查看，不能再提交。可以随时恢复。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">取消</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="danger">归档</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ),
    },
  ],
};

export function Examples({ slug }: { slug: string }) {
  const examples = EXAMPLES[slug];

  if (!examples) {
    return null;
  }

  return (
    <div className="s-stack">
      {examples.map((example) => (
        <div key={example.title} className="s-stack-tight">
          <h2 className="s-h3">{example.title}</h2>
          <div>
            <Preview block={example.block}>{example.node}</Preview>
            <CodeBlock code={example.code} />
          </div>
        </div>
      ))}
    </div>
  );
}
