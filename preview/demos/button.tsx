/**
 * Button 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files，也不会被安装到用户项目。
 * 组合与站点原来的示例逐字一致，`s-*` 类名由站点样式表提供，因此视觉不需要重写。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";

export function Variants() {
  return (
    <div className="s-row">
      <Button>保存更改</Button>
      <Button variant="secondary">预览</Button>
      <Button variant="ghost">取消</Button>
      <Button variant="danger">删除</Button>
    </div>
  );
}

export function States() {
  return (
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
  );
}

export function Morph() {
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

export function Link() {
  return (
    <Button asChild>
      <a href="#button">查看组件</a>
    </Button>
  );
}
