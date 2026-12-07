"use client";

import { Mail } from "lucide-react";
import { Badge } from "@/registry/uiora/badge/badge";
import { Button } from "@/registry/uiora/button/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/uiora/card/card";
import { Input } from "@/registry/uiora/input/input";
import { Switch } from "@/registry/uiora/switch/switch";

export function HeroPreview() {
  return (
    <Card style={{ width: "100%", maxWidth: 520 }}>
      <CardHeader>
        <div className="s-row" style={{ justifyContent: "space-between" }}>
          <CardTitle>通知</CardTitle>
          <Badge tone="success" dot>
            已开启
          </Badge>
        </div>
        <CardDescription>选择你希望收到哪些提醒。</CardDescription>
      </CardHeader>
      <CardContent>
        <Switch
          defaultChecked
          align="end"
          label="每周摘要"
          description="每周一上午发送上周数据。"
        />
        <Switch
          align="end"
          label="失败重试提醒"
          description="任务连续失败 3 次后通知我。"
        />
        <Input
          placeholder="额外收件人邮箱"
          aria-label="额外收件人邮箱"
          leading={<Mail aria-hidden="true" size={16} strokeWidth={1.75} />}
        />
      </CardContent>
      <CardFooter>
        <Button size="sm">保存</Button>
        <Button size="sm" variant="ghost">
          稍后
        </Button>
      </CardFooter>
    </Card>
  );
}
