"use client";

import type * as React from "react";
import { Search, Mail } from "lucide-react";

import { Button } from "@/registry/uiora/button/button";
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
