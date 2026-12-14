/**
 * SearchField 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SearchField } from "../../registry/uiora/search-field/search-field";

const members = ["林清", "周予安", "陈望", "Alex Rivera"];

export function MemberSearch() {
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
