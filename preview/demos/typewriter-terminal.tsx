/**
 * TypewriterTerminal demo (preview only, not part of registry files).
 */
import {
  TypewriterTerminal,
  type TypewriterTerminalStep,
} from "../../registry/uiora/typewriter-terminal/typewriter-terminal";
import "./typewriter-terminal.demo.css";

const steps: TypewriterTerminalStep[] = [
  {
    command: "npx create-next-app@latest acme --ts --app",
    output: [
      { text: "Creating a new Next.js app in ~/acme", tone: "muted" },
      { kind: "progress", label: "Installing dependencies", duration: 1.7 },
      { text: "Success! Created acme in 6.4s", tone: "success" },
    ],
  },
  {
    command: "cd acme && npx shadcn@latest add @uiora/button",
    output: [
      { kind: "task", label: "Resolving @uiora/button", done: "0.4s", duration: 0.55 },
      { kind: "task", label: "Writing components/button.tsx", done: "0.2s", duration: 0.4 },
      { text: "Added 2 files to registry/components", tone: "success" },
    ],
  },
  {
    cwd: "~/acme",
    command: "npm run dev",
    output: [
      { text: "Next.js 16.0 with Turbopack", tone: "muted" },
      { text: "Local: http://localhost:3000", tone: "default" },
      { text: "Ready in 812ms", tone: "success" },
    ],
  },
];

export function TypewriterTerminalDemo() {
  return (
    <div className="demo">
      <TypewriterTerminal
        title="zsh"
        steps={steps}
        rows={11}
      />
    </div>
  );
}
