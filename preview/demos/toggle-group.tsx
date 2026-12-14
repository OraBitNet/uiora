/**
 * ToggleGroup 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Underline,
} from "lucide-react";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../registry/uiora/toggle-group/toggle-group";

export function TextStyle() {
  const [fontStyles, setFontStyles] = React.useState(["underline"]);
  const [alignment, setAlignment] = React.useState<string[]>([]);

  const align = alignment[0] as "left" | "center" | "right" | "justify" | undefined;

  return (
    <div className="s-toggle-demo">
      <div className="s-toggle-toolbar">
        <ToggleGroup
          type="multiple"
          label="Text style"
          value={fontStyles}
          onValueChange={setFontStyles}
        >
          <ToggleGroupItem value="bold" label="Bold">
            <Bold />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" label="Italic">
            <Italic />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" label="Underline">
            <Underline />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          type="multiple"
          label="Alignment"
          value={alignment}
          onValueChange={setAlignment}
        >
          <ToggleGroupItem value="left" label="Align left">
            <AlignLeft />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" label="Align center">
            <AlignCenter />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" label="Align right">
            <AlignRight />
          </ToggleGroupItem>
          <ToggleGroupItem value="justify" label="Justify">
            <AlignJustify />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="s-toggle-page">
        <p
          className="s-toggle-text"
          data-bold={fontStyles.includes("bold") || undefined}
          data-italic={fontStyles.includes("italic") || undefined}
          data-underline={fontStyles.includes("underline") || undefined}
          style={{ textAlign: align }}
        >
          Spring release notes are ready for review.
        </p>
      </div>
    </div>
  );
}