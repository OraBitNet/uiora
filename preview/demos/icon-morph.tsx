/**
 * IconMorph 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { IconMorph } from "../../registry/uiora/icon-morph/icon-morph";

const morphIcons = [
  { name: "menu", label: "菜单" },
  { name: "play", label: "播放" },
  { name: "plus", label: "添加" },
  { name: "copy", label: "复制" },
  { name: "theme", label: "主题" },
  { name: "chevron", label: "展开" },
  { name: "bell", label: "通知" },
  { name: "heart", label: "喜欢" },
] as const;

export function IconSet() {
  const [states, setStates] = React.useState<Record<string, boolean>>({});

  return (
    <div className="s-row">
      {morphIcons.map((item) => (
        <button
          key={item.name}
          type="button"
          className="s-icon-button"
          aria-label={item.label}
          aria-pressed={states[item.name] ?? false}
          onClick={() =>
            setStates((current) => ({
              ...current,
              [item.name]: !current[item.name],
            }))
          }
        >
          <IconMorph name={item.name} state={states[item.name] ?? false} />
        </button>
      ))}
    </div>
  );
}
