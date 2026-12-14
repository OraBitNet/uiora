/**
 * TagInput 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { TagInput } from "../../registry/uiora/tag-input/tag-input";

export function Tags() {
  const [tags, setTags] = React.useState(["设计", "动效"]);

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <TagInput
        label="标签"
        value={tags}
        onValueChange={setTags}
        description="按 Enter 或逗号添加"
      />
    </div>
  );
}
