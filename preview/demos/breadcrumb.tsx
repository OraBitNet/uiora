/**
 * Breadcrumb 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ChevronRight, FileText } from "lucide-react";
import { Breadcrumb } from "../../registry/uiora/breadcrumb/breadcrumb";

const breadcrumbTree: Record<string, string[]> = {
  项目: ["Arc 发布", "增长实验", "计费改版"],
  "Arc 发布": ["设计评审", "发布说明"],
  设计评审: ["动效调整", "终稿文案"],
};

export function ProjectBreadcrumb() {
  const [trail, setTrail] = React.useState(["项目", "Arc 发布", "设计评审"]);
  const current = trail[trail.length - 1];
  const pages = breadcrumbTree[current] ?? [];
  return (
    <div className="s-nav-breadcrumb">
      <div className="s-nav-bc-frame">
        <div className="s-nav-bc-frame-inner">
          <Breadcrumb
            items={trail.map((label, index) => ({
              label,
              onClick: index < trail.length - 1 ? () => setTrail(trail.slice(0, index + 1)) : undefined,
            }))}
          />
        </div>
      </div>
      <div className="s-nav-bc-pages">
        {pages.length > 0 ? (
          <ul className="s-nav-bc-list" aria-label={`${current}中的页面`}>
            {pages.map((page) => (
              <li key={page}>
                <button type="button" className="s-nav-bc-row" onClick={() => setTrail([...trail, page])}>
                  <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{page}</span>
                  <ChevronRight size={16} strokeWidth={1.75} className="s-nav-bc-chevron" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="s-nav-bc-empty">{current}中没有页面</p>
        )}
      </div>
    </div>
  );
}
