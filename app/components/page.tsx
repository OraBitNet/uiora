import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/components/site/docs-shell";
import { componentItems } from "@/registry/registry";

export const metadata: Metadata = {
  title: "组件",
  description: "uiora 提供的组件，按用途分组。",
};

const CATEGORIES = ["基础", "按钮", "手势", "表单", "数据展示", "浮层"] as const;

export default function ComponentsPage() {
  return (
    <DocsShell>
      <div className="s-page-head">
        <h1 className="s-h1">组件</h1>
        <p className="s-lede">
          每个组件都以源码形式安装到你的项目里。点进去可以看到示例、可用的
          props，以及什么时候不该用它。
        </p>
      </div>

      {CATEGORIES.map((category) => {
        const items = componentItems.filter(
          (item) => item.category === category,
        );
        if (items.length === 0) return null;

        return (
          <section key={category} className="s-section">
            <h2 className="s-h3">{category}</h2>
            <div className="s-grid s-grid-tight">
              {items.map((item) => (
                <Link
                  key={item.name}
                  href={`/components/${item.name}`}
                  className="s-tile"
                >
                  <span className="s-tile-name">{item.title}</span>
                  <span className="s-tile-desc">{item.description}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </DocsShell>
  );
}
