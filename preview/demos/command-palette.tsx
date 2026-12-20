import { CommandPalette } from "../../registry/uiora/blocks/command-palette/command-palette";
import { commandPaletteItems } from "../../registry/uiora/blocks/command-palette/command-palette.data";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        minHeight: "100vh",
        placeItems: "center",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "min(100%, 560px)" }}>
        <CommandPalette items={[...commandPaletteItems]} autoFocus />
      </div>
    </div>
  );
}
