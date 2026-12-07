"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { componentItems } from "@/registry/registry";

const CATEGORIES = ["基础", "按钮", "手势", "表单", "数据展示", "浮层"] as const;

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="s-side" aria-label="组件导航">
      {CATEGORIES.map((category) => {
        const items = componentItems.filter(
          (item) => item.category === category,
        );
        if (items.length === 0) return null;

        return (
          <div key={category} className="s-side-group">
            <div className="s-side-title">{category}</div>
            {items.map((item) => {
              const href = `/components/${item.name}`;
              return (
                <Link
                  key={item.name}
                  href={href}
                  data-active={pathname === href ? "" : undefined}
                >
                  {item.title}
                </Link>
              );
            })}
          </div>
        );
      })}
    </aside>
  );
}
