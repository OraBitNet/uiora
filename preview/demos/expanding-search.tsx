/**
 * ExpandingSearch 演示（预览专用，不进 registry files）。
 */
import { ExpandingSearch } from "../../registry/uiora/expanding-search/expanding-search";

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

export function HeaderSearch() {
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
