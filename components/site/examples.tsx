"use client";

import * as React from "react";
import {
  Archive,
  Check,
  Copy,
  CreditCard,
  FileText,
  Forward,
  Heart,
  Link2,
  MailOpen,
  PartyPopper,
  Pencil,
  Play,
  Redo2,
  Reply,
  ReplyAll,
  Settings,
  Share2,
  ThumbsUp,
  Trash2,
  Undo2,
  UserRound,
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
import { DropdownMenu } from "@/registry/uiora/dropdown-menu/dropdown-menu";
import { ContextMenu } from "@/registry/uiora/context-menu/context-menu";
import { UserMenu } from "@/registry/uiora/user-menu/user-menu";
import { Input } from "@/registry/uiora/input/input";
import { Textarea } from "@/registry/uiora/textarea/textarea";
import { PasswordField } from "@/registry/uiora/password-field/password-field";
import { PasswordStrength } from "@/registry/uiora/password-strength/password-strength";
import { SearchField } from "@/registry/uiora/search-field/search-field";
import { ExpandingSearch } from "@/registry/uiora/expanding-search/expanding-search";
import { InlineEdit } from "@/registry/uiora/inline-edit/inline-edit";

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

const dropdownMenuCode = `<DropdownMenu
  label="操作"
  items={[
    { label: "重命名", icon: <Pencil size={15} />, onSelect: rename },
    { label: "复制", icon: <Copy size={15} />, onSelect: duplicate },
    {
      label: "删除",
      icon: <Trash2 size={15} />,
      destructive: true,
      separatorBefore: true,
      onSelect: remove,
    },
  ]}
/>`;

const contextMenuCode = `<ContextMenu
  label="文件操作"
  items={[
    { id: "copy", label: "复制链接", icon: <Link2 size={15} />, onSelect: copyLink },
    {
      id: "delete",
      label: "删除文件",
      icon: <Trash2 size={15} />,
      destructive: true,
      onSelect: remove,
    },
  ]}
>
  <div className="s-menu-target">
    <FileText size={18} strokeWidth={1.75} aria-hidden="true" />
    <span className="s-menu-target-text">
      <span className="s-swipe-title">季度报告.pdf</span>
      <span className="s-swipe-preview">右键、轻点或按 Shift+F10 打开</span>
    </span>
  </div>
</ContextMenu>`;

const userMenuCode = `<UserMenu
  user={{ name: "林清", email: "linqing@uiora.dev", plan: "Pro" }}
  showName
  theme={theme}
  onThemeChange={setTheme}
  items={[
    { label: "个人资料", icon: <UserRound size={16} />, onSelect: openProfile },
    { label: "设置", icon: <Settings size={16} />, keys: ["⌘", ","], onSelect: openSettings },
    { label: "账单", icon: <CreditCard size={16} />, onSelect: openBilling },
  ]}
  onSignOut={signOut}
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

const dropdownActions = [
  {
    label: "重命名",
    icon: <Pencil size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "复制",
    icon: <Copy size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "删除",
    icon: <Trash2 size={15} strokeWidth={1.75} />,
    destructive: true,
    separatorBefore: true,
    onSelect: () => {},
  },
];

const contextItems = [
  {
    id: "copy",
    label: "复制链接",
    icon: <Link2 size={15} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    id: "delete",
    label: "删除文件",
    icon: <Trash2 size={15} strokeWidth={1.75} />,
    destructive: true,
    onSelect: () => {},
  },
];

const accountItems = [
  {
    label: "个人资料",
    icon: <UserRound size={16} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "设置",
    icon: <Settings size={16} strokeWidth={1.75} />,
    keys: ["⌘", ","],
    onSelect: () => {},
  },
  {
    label: "账单",
    icon: <CreditCard size={16} strokeWidth={1.75} />,
    onSelect: () => {},
  },
];

function UserMenuDemo() {
  const [theme, setTheme] = React.useState<"light" | "dark" | "system">("system");

  return (
    <UserMenu
      user={{ name: "林清", email: "linqing@uiora.dev", plan: "Pro" }}
      showName
      theme={theme}
      onThemeChange={setTheme}
      items={accountItems}
      onSignOut={async () => {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }}
    />
  );
}

const inputCode = `<Input
  label="项目名称"
  value={name}
  onChange={(event) => setName(event.target.value)}
  maxLength={40}
  description={\`还可输入 \${40 - name.length} 个字符\`}
/>`;

const inputErrorCode = `<Input
  label="邮箱"
  defaultValue="linqing@"
  error="请输入完整的邮箱地址"
/>`;

const textareaCode = `<Textarea
  label="项目简介"
  rows={3}
  value={bio}
  maxLength={280}
  onChange={(event) => setBio(event.target.value)}
  description={\`还可以写 \${280 - bio.length} 个字符\`}
/>`;

const passwordFieldCode = `<PasswordField
  label="密码"
  name="password"
  autoComplete="current-password"
  description="至少 8 位，建议混合字母与数字。"
/>`;

const passwordStrengthCode = `<PasswordStrength
  label="新密码"
  name="new-password"
  autoComplete="new-password"
  onValueChange={(_, strength) => setLevel(strength.level)}
/>`;

const searchFieldCode = `<SearchField
  label="搜索成员"
  placeholder="姓名或邮箱"
  value={query}
  onValueChange={setQuery}
/>`;

const expandingSearchCode = `<ExpandingSearch
  label="搜索项目与文档"
  items={items}
  suggestions={recentItems}
  onSelect={(item) => open(item.id)}
/>`;

const inlineEditCode = `<InlineEdit
  as="h2"
  label="项目名称"
  value={name}
  validate={(next) => (next.trim() ? null : "名称不能为空")}
  onSave={saveName}
/>`;

const inlineEditMultilineCode = `<InlineEdit
  as="p"
  variant="body"
  multiline
  label="项目描述"
  value={description}
  onSave={saveDescription}
/>`;

function InputDemo() {
  const [name, setName] = React.useState("季度产品评审");

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Input
        label="项目名称"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        description={`还可输入 ${40 - name.length} 个字符`}
      />
    </div>
  );
}

function TextareaDemo() {
  const [bio, setBio] = React.useState("用一句话描述这个项目的目标。");

  return (
    <div style={{ width: "100%", maxWidth: 420 }}>
      <Textarea
        label="项目简介"
        rows={3}
        value={bio}
        maxLength={280}
        onChange={(event) => setBio(event.target.value)}
        description={`还可以写 ${280 - bio.length} 个字符`}
      />
    </div>
  );
}

function PasswordFieldDemo() {
  return (
    <div style={{ width: "100%", maxWidth: 320 }}>
      <PasswordField
        label="密码"
        name="password"
        autoComplete="current-password"
        description="至少 8 位，建议混合字母与数字。"
      />
    </div>
  );
}

function PasswordStrengthDemo() {
  const [, setLevel] = React.useState(0);

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <PasswordStrength
        label="新密码"
        name="new-password"
        autoComplete="new-password"
        onValueChange={(_, strength) => setLevel(strength.level)}
      />
    </div>
  );
}

const members = ["林清", "周予安", "陈望", "Alex Rivera"];

function SearchFieldDemo() {
  const [query, setQuery] = React.useState("");
  const results = members.filter((member) => member.includes(query));

  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <SearchField
        label="搜索成员"
        placeholder="姓名或邮箱"
        value={query}
        onValueChange={setQuery}
      />
      <p className="s-small">
        {query ? `匹配 ${results.length} 位成员` : `共 ${members.length} 位成员`}
      </p>
    </div>
  );
}

const searchItems = [
  {
    id: "registry",
    title: "registry 校验",
    group: "文档",
    meta: "昨天更新",
    keywords: ["字段", "安装"],
  },
  {
    id: "motion",
    title: "动效 token",
    group: "文档",
    meta: "三天前更新",
    keywords: ["spring", "duration"],
  },
  {
    id: "inbox",
    title: "收件箱",
    group: "项目",
    meta: "12 条未读",
  },
  {
    id: "billing",
    title: "账单与用量",
    group: "设置",
    meta: "本月",
  },
];

const recentItems = [
  { id: "inbox", title: "收件箱", group: "最近" },
  { id: "registry", title: "registry 校验", group: "最近" },
];

function ExpandingSearchDemo() {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        maxWidth: 640,
        minHeight: 120,
        alignItems: "flex-start",
        justifyContent: "flex-end",
      }}
    >
      <ExpandingSearch
        label="搜索项目与文档"
        items={searchItems}
        suggestions={recentItems}
        onSelect={() => {}}
      />
    </div>
  );
}

function InlineEditDemo() {
  const [name, setName] = React.useState("季度增长计划");

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <InlineEdit
        as="h2"
        label="项目名称"
        value={name}
        validate={(next) => (next.trim() ? null : "名称不能为空")}
        onSave={async (next) => {
          await new Promise((resolve) => setTimeout(resolve, 700));
          setName(next);
        }}
      />
    </div>
  );
}

function InlineEditMultilineDemo() {
  const [description, setDescription] = React.useState(
    "每周同步一次进度，重点看留存与付费转化。",
  );

  return (
    <div style={{ width: "100%", maxWidth: 420 }}>
      <InlineEdit
        as="p"
        variant="body"
        multiline
        label="项目描述"
        value={description}
        onSave={(next) => setDescription(next)}
      />
    </div>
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

  "dropdown-menu": [
    {
      title: "触发器上的动作列表",
      code: dropdownMenuCode,
      node: <DropdownMenu label="操作" items={dropdownActions} />,
    },
  ],

  "context-menu": [
    {
      title: "右键与键盘打开",
      code: contextMenuCode,
      node: (
        <ContextMenu label="文件操作" items={contextItems}>
          <div className="s-menu-target">
            <FileText size={18} strokeWidth={1.75} aria-hidden="true" />
            <span className="s-menu-target-text">
              <span className="s-swipe-title">季度报告.pdf</span>
              <span className="s-swipe-preview">
                右键、轻点或按 Shift+F10 打开
              </span>
            </span>
          </div>
        </ContextMenu>
      ),
    },
  ],

  "user-menu": [
    {
      title: "头像后的账户入口",
      code: userMenuCode,
      node: <UserMenuDemo />,
    },
  ],

  input: [
    {
      title: "单行输入与实时计数",
      code: inputCode,
      node: <InputDemo />,
    },
    {
      title: "错误提示",
      code: inputErrorCode,
      node: (
        <div style={{ width: "100%", maxWidth: 360 }}>
          <Input
            label="邮箱"
            defaultValue="linqing@"
            error="请输入完整的邮箱地址"
          />
        </div>
      ),
    },
  ],

  textarea: [
    {
      title: "多行输入与字数",
      code: textareaCode,
      node: <TextareaDemo />,
    },
  ],

  "password-field": [
    {
      title: "登录密码",
      code: passwordFieldCode,
      node: <PasswordFieldDemo />,
    },
  ],

  "password-strength": [
    {
      title: "新建密码与强度",
      code: passwordStrengthCode,
      node: <PasswordStrengthDemo />,
    },
  ],

  "search-field": [
    {
      title: "就地过滤",
      code: searchFieldCode,
      node: <SearchFieldDemo />,
    },
  ],

  "expanding-search": [
    {
      title: "页头展开搜索",
      code: expandingSearchCode,
      node: <ExpandingSearchDemo />,
    },
  ],

  "inline-edit": [
    {
      title: "标题就地重命名",
      code: inlineEditCode,
      node: <InlineEditDemo />,
    },
    {
      title: "多行描述",
      code: inlineEditMultilineCode,
      node: <InlineEditMultilineDemo />,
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
