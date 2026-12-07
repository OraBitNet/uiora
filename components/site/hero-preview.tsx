"use client";

import { Copy, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/registry/uiora/button/button";
import { DropdownMenu } from "@/registry/uiora/dropdown-menu/dropdown-menu";

const actions = [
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

export function HeroPreview() {
  return (
    <div className="s-hero-panel">
      <div className="s-hero-panel-head">
        <span className="s-hero-panel-title">项目操作</span>
        <span className="s-hero-panel-meta">按钮与菜单</span>
      </div>
      <p className="s-hero-panel-body">
        主操作保持唯一，其余动作收进菜单；按下时在原位给出结果，焦点始终留在触发器上。
      </p>
      <div className="s-row">
        <Button>发布版本</Button>
        <DropdownMenu label="更多操作" items={actions} />
      </div>
    </div>
  );
}
