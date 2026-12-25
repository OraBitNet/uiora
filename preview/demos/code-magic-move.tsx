/** Preview-only demo for CodeMagicMove; not part of the registry files. */
import { CodeMagicMove } from "../../registry/uiora/code-magic-move/code-magic-move";

export function CodeMagicMoveDemo() {
  return (
    <div style={{ width: "min(100%, 680px)" }}>
      <CodeMagicMove
        filename="save-button.tsx"
        label="Building a save button"
        steps={[
          {
            title: "Start with a label",
            code: `function Save() {\n  return (\n    <Button>Save</Button>\n  )\n}`,
          },
          {
            title: "Handle the click",
            code: `function Save({ save }) {\n  return (\n    <Button onClick={save}>\n      Save\n    </Button>\n  )\n}`,
          },
          {
            title: "Prevent a second save",
            code: `function Save({ save, busy }) {\n  return (\n    <Button\n      onClick={save}\n      disabled={busy}\n    >\n      Save\n    </Button>\n  )\n}`,
          },
          {
            title: "Show progress",
            code: `function Save({ save, busy }) {\n  return (\n    <Button\n      onClick={save}\n      disabled={busy}\n    >\n      {busy ? "Saving" : "Save"}\n    </Button>\n  )\n}`,
          },
        ]}
      />
    </div>
  );
}
