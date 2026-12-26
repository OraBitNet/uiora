"use client";

import * as React from "react";
import { AlertCircle, Box, Check, KeyRound, Loader2, Rocket } from "lucide-react";
import { CopyButton } from "../copy-button/copy-button";
import { cx } from "../lib/cx";
import styles from "./install-snippet.module.css";

export type InstallSnippetPackageManager = "npm" | "pnpm" | "yarn" | "bun";

export interface InstallSnippetSnippet {
  file?: string;
  code: string;
}

export type InstallSnippetInstall =
  | { packages: Record<InstallSnippetPackageManager, string> }
  | InstallSnippetSnippet;

export interface InstallSnippetFramework {
  id: string;
  label: string;
  install: InstallSnippetInstall;
  key: InstallSnippetSnippet;
  code: InstallSnippetSnippet;
}

export interface InstallSnippetProps {
  /** Card title. */
  title?: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  /** Muted label at the top right, such as the SDK version. Pass null to hide it. */
  version?: React.ReactNode;
  /** One entry per tab. Write {{key}} where the API key goes. */
  frameworks?: InstallSnippetFramework[];
  /** Controls the selected framework id. Pair with onFrameworkChange. */
  framework?: string;
  /** Framework selected on mount when uncontrolled. */
  defaultFramework?: string;
  /** Called when someone picks another framework tab. */
  onFrameworkChange?: (id: string) => void;
  /** Controls the package manager used in step 1. */
  packageManager?: InstallSnippetPackageManager;
  /** Package manager selected on mount when uncontrolled. */
  defaultPackageManager?: InstallSnippetPackageManager;
  /** Called when the package manager changes. */
  onPackageManagerChange?: (id: InstallSnippetPackageManager) => void;
  /** Controlled key. When set, the snippets show it and Generate key is hidden. */
  apiKey?: string;
  /** Shown, tinted, wherever {{key}} appears until a key exists. */
  keyPlaceholder?: string;
  /** Creates a real key. Resolve with the key and it wipes into step 2; reject to show Try again. */
  generateKey?: (signal: AbortSignal) => Promise<string>;
  /** Called with each new key. */
  onKeyGenerated?: (key: string) => void;
  /** Called after a copy with the exact clipboard text. */
  onCopy?: (step: "install" | "key" | "code", value: string) => void;
  className?: string;
}

const PACKAGE_MANAGERS: Array<{ id: InstallSnippetPackageManager; label: string; path: string }> = [
  {
    id: "npm",
    label: "npm",
    path: "M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z",
  },
  {
    id: "pnpm",
    label: "pnpm",
    path: "M0 0v7.5h7.5V0zm8.25 0v7.5h7.498V0zm8.25 0v7.5H24V0zM2 2h3.5v3.5H2zm8.25 0h3.498v3.5H10.25zm8.25 0H22v3.5h-3.5zM8.25 8.25v7.5h7.498v-7.5zm8.25 0v7.5H24v-7.5zm2 2H22v3.5h-3.5zM0 16.5V24h7.5v-7.5zm8.25 0V24h7.498v-7.5zm8.25 0V24H24v-7.5z",
  },
  {
    id: "yarn",
    label: "yarn",
    path: "M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm.768 4.105c.183 0 .363.053.525.157.125.083.287.185.755 1.154.31-.088.468-.042.551-.019.204.056.366.19.463.375.477.917.542 2.553.334 3.605-.241 1.232-.755 2.029-1.131 2.576.324.329.778.899 1.117 1.825.278.774.31 1.478.273 2.015a5.51 5.51 0 0 0 .602-.329c.593-.366 1.487-.917 2.553-.931.714-.009 1.269.445 1.353 1.103a1.23 1.23 0 0 1-.945 1.362c-.649.158-.95.278-1.821.843-1.232.797-2.539 1.242-3.012 1.39a1.686 1.686 0 0 1-.704.343c-.737.181-3.266.315-3.466.315h-.046c-.783 0-1.214-.241-1.45-.491-.658.329-1.51.19-2.122-.134a1.078 1.078 0 0 1-.58-1.153 1.243 1.243 0 0 1-.153-.195c-.162-.25-.528-.936-.454-1.946.056-.723.556-1.367.88-1.71a5.522 5.522 0 0 1 .408-2.256c.306-.727.885-1.348 1.32-1.737-.32-.537-.644-1.367-.329-2.21.227-.602.412-.936.82-1.08h-.005c.199-.074.389-.153.486-.259a3.418 3.418 0 0 1 2.298-1.103c.037-.093.079-.185.125-.283.31-.658.639-1.029 1.024-1.168a.94.94 0 0 1 .328-.06z",
  },
  {
    id: "bun",
    label: "bun",
    path: "M12 22.596c6.628 0 12-4.338 12-9.688 0-3.318-2.057-6.248-5.219-7.986-1.286-.715-2.297-1.357-3.139-1.89C14.058 2.025 13.08 1.404 12 1.404c-1.097 0-2.334.785-3.966 1.821a49.92 49.92 0 0 1-2.816 1.697C2.057 6.66 0 9.59 0 12.908c0 5.35 5.372 9.687 12 9.687v.001Z",
  },
];

const FRAMEWORK_PATHS: Record<string, string> = {
  next: "M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z",
  react: "M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z",
  vue: "M24 1.61H14.06L12 5.16 9.94 1.61H0L12 22.39ZM12 14.08 5.16 2.23h4.43L12 6.41l2.41-4.18h4.43Z",
  html: "M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z",
};

const defaultFrameworks: InstallSnippetFramework[] = [
  {
    id: "next",
    label: "Next.js",
    install: {
      packages: {
        npm: "npm install @pulse/next",
        pnpm: "pnpm add @pulse/next",
        yarn: "yarn add @pulse/next",
        bun: "bun add @pulse/next",
      },
    },
    key: { file: ".env.local", code: "NEXT_PUBLIC_PULSE_KEY={{key}}" },
    code: {
      file: "app/layout.tsx",
      code: 'import { Pulse } \u0066rom \u0022@pulse/next\u0022;\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}<Pulse /></body>\n    </html>\n  );\n}',
    },
  },
  {
    id: "react",
    label: "React",
    install: {
      packages: {
        npm: "npm install @pulse/react",
        pnpm: "pnpm add @pulse/react",
        yarn: "yarn add @pulse/react",
        bun: "bun add @pulse/react",
      },
    },
    key: { file: ".env", code: "VITE_PULSE_KEY={{key}}" },
    code: {
      file: "src/main.tsx",
      code: 'import { Pulse } \u0066rom \u0022@pulse/react\u0022;\n\ncreateRoot(document.getElementById(\u0022root\u0022)!).render(\n  <Pulse apiKey={import.meta.env.VITE_PULSE_KEY}>\n    <App />\n  </Pulse>,\n);',
    },
  },
  {
    id: "vue",
    label: "Vue",
    install: {
      packages: {
        npm: "npm install @pulse/vue",
        pnpm: "pnpm add @pulse/vue",
        yarn: "yarn add @pulse/vue",
        bun: "bun add @pulse/vue",
      },
    },
    key: { file: ".env", code: "VITE_PULSE_KEY={{key}}" },
    code: {
      file: "src/main.ts",
      code: 'import { createApp } \u0066rom \u0022vue\u0022;\nimport { PulsePlugin } \u0066rom \u0022@pulse/vue\u0022;\nimport App \u0066rom \u0022./App.vue\u0022;\n\ncreateApp(App)\n  .use(PulsePlugin, { apiKey: import.meta.env.VITE_PULSE_KEY })\n  .mount(\u0022#app\u0022);',
    },
  },
  {
    id: "html",
    label: "HTML",
    install: {
      file: "index.html",
      code: '<script src="https://cdn.pulse.dev/v2/pulse.js"></script>',
    },
    key: { file: "index.html", code: '<script>Pulse.init("{{key}}");</script>' },
    code: {
      file: "index.html",
      code: '<!doctype html>\n<html lang="en">\n  <head>\n    <script src="https://cdn.pulse.dev/v2/pulse.js"></script>\n  </head>\n  <body>\n    <script>Pulse.init("{{key}}");</script>\n  </body>\n</html>',
    },
  },
];

const TOKEN_PATTERN =
  /<!--[\s\S]*?-->|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<\/?[A-Za-z][\w.-]*|\/?>|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|@[A-Za-z0-9_./-]+|[A-Za-z_$][\w$.-]*|\d+(?:\.\d+)?|[{}[\]();,.:=+*/!?|&-]/g;

const TOKEN_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "const",
  "function",
  "return",
  "new",
  "await",
  "async",
  "if",
  "else",
  "true",
  "false",
  "null",
  "undefined",
  "createRoot",
  "createApp",
  "use",
]);

function highlightLine(line: string, key: string | null, language: string) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let index = 0;
  let firstWord = true;
  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const value = match[0];
    const start = match.index ?? 0;
    if (cursor < start) parts.push(line.slice(cursor, start));
    const after = line.slice(start + value.length);
    const before = line.slice(0, start);
    let className: string | undefined;
    if (value.startsWith("//") || value.startsWith("/*") || value.startsWith("<!--")) {
      className = styles.comment;
    } else if (value.startsWith('"') || value.startsWith("'") || value.startsWith("`")) {
      className = styles.string;
    } else if (/^\d/.test(value)) {
      className = styles.number;
    } else if (/^<\/?[A-Za-z]/.test(value)) {
      className = styles.tag;
    } else if (value === "<>" || value === "</>" || value === ">" || value === "/>") {
      className = styles.punctuation;
    } else if (language === "shell") {
      if (/^[A-Z][A-Z0-9_]+$/.test(value) && after.trimStart().startsWith("=")) {
        className = styles.property;
      } else if (!before.trim() && firstWord) {
        className = styles.command;
        firstWord = false;
      } else if (value.startsWith("@") || value.includes("/") || value.includes(".")) {
        className = styles.packageName;
      } else if (value.startsWith("-")) {
        className = styles.attribute;
      } else if (TOKEN_KEYWORDS.has(value)) {
        className = styles.keyword;
      }
    } else if (TOKEN_KEYWORDS.has(value)) {
      className = styles.keyword;
    } else if (after.trimStart().startsWith("=")) {
      className = styles.attribute;
    } else if (/^[A-Z]/.test(value) && !after.trimStart().startsWith("(")) {
      className = styles.tag;
    } else if (after.trimStart().startsWith("(")) {
      className = styles.function;
    } else if (/^[{}[\]();,.:=+*/!?|&-]$/.test(value)) {
      className = styles.punctuation;
    }
    if (key && value.includes(key) && className !== styles.comment) className = styles.keyToken;
    parts.push(
      className ? (
        <span key={`${key ?? "placeholder"}-${index}-${start}`} className={className}>{value}</span>
      ) : (
        value
      ),
    );
    cursor = start + value.length;
    index += 1;
  }
  if (cursor < line.length) parts.push(line.slice(cursor));
  return parts;
}

function FrameworkMark({ id }: { id: string }) {
  const path = FRAMEWORK_PATHS[id];
  if (path) {
    return (
      <svg className={styles.frameworkMark} viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} fill="currentColor" />
      </svg>
    );
  }
  return <span className={styles.frameworkMarkFallback} aria-hidden="true">{id.slice(0, 1).toUpperCase()}</span>;
}

function PackageMark({ path }: { path: string }) {
  return (
    <svg className={styles.pmMark} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

function SnippetBlock({
  snippet,
  language,
  label,
  keyValue,
  minLines = 1,
  onCopied,
}: {
  snippet: InstallSnippetSnippet;
  language: string;
  label: string;
  keyValue: string | null;
  minLines?: number;
  onCopied: () => void;
}) {
  const lines = snippet.code.split("\n");
  const display = keyValue
    ? snippet.code.split("{{key}}").join(keyValue)
    : snippet.code;
  return (
    <div className={styles.snippet}>
      <div className={styles.snippetHead}>
        <span className={styles.snippetFile}>{snippet.file ?? language}</span>
        <CopyButton
          value={display}
          label={label}
          iconOnly
          variant="plain"
          className={styles.copy}
          onCopied={onCopied}
        />
      </div>
      <pre
        role="region"
        className={styles.pre}
        aria-label={`${snippet.file ?? language} snippet`}
        tabIndex={0}
        style={{ "--min-lines": minLines } as React.CSSProperties}
      >
        <code key={`${snippet.file ?? ""}-${snippet.code}`} className={styles.codeLines}>
          {lines.map((_line, index) => (
            <span key={index} className={styles.line}>
              <span className={styles.lineNo} aria-hidden="true">{index + 1}</span>
              <span className={styles.lineCode}>{highlightLine(display.split("\n")[index] ?? "", keyValue, language)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export const InstallSnippet = React.forwardRef<HTMLElement, InstallSnippetProps>(
  function InstallSnippet(
    {
      title = "Get started in 30 seconds",
      description = "Three steps to your first event.",
      version = "v2.4.0",
      frameworks = defaultFrameworks,
      framework: controlledFramework,
      defaultFramework,
      onFrameworkChange,
      packageManager: controlledPackageManager,
      defaultPackageManager = "npm",
      onPackageManagerChange,
      apiKey,
      keyPlaceholder = "YOUR_PULSE_KEY",
      generateKey,
      onKeyGenerated,
      onCopy,
      className,
    },
    ref,
  ) {
    const [ownFramework, setOwnFramework] = React.useState(defaultFramework ?? frameworks[0]?.id ?? "");
    const [ownPackageManager, setOwnPackageManager] = React.useState(defaultPackageManager);
    const [generatedKey, setGeneratedKey] = React.useState<string | null>(null);
    const [pending, setPending] = React.useState(false);
    const [error, setError] = React.useState("");
    const [completed, setCompleted] = React.useState<Record<"install" | "key" | "code", boolean>>({
      install: false,
      key: false,
      code: false,
    });
    const [announcement, setAnnouncement] = React.useState("");
    const abort = React.useRef<AbortController | null>(null);
    const framework = controlledFramework ?? ownFramework;
    const packageManager = controlledPackageManager ?? ownPackageManager;
    const selected = frameworks.find((item) => item.id === framework) ?? frameworks[0];
    const displayKey = apiKey ?? generatedKey;
    const simulated = !generateKey && !apiKey;

    React.useEffect(() => () => abort.current?.abort(), []);

    React.useEffect(() => {
      if (!frameworks.length) return;
      if (!frameworks.some((item) => item.id === framework)) {
        setOwnFramework(frameworks[0].id);
      }
    }, [framework, frameworks]);

    const setFramework = (id: string) => {
      if (controlledFramework === undefined) setOwnFramework(id);
      onFrameworkChange?.(id);
      setAnnouncement(`${frameworks.find((item) => item.id === id)?.label ?? id} snippets`);
    };

    const setPackageManager = (id: InstallSnippetPackageManager) => {
      if (controlledPackageManager === undefined) setOwnPackageManager(id);
      onPackageManagerChange?.(id);
    };

    const markCopied = (step: "install" | "key" | "code", value: string) => {
      setCompleted((current) => ({ ...current, [step]: true }));
      setAnnouncement(
        step === "install" ? "Install step done" : step === "key" ? "Key step done" : "Ship step done",
      );
      onCopy?.(step, value);
    };

    const makeKey = async () => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      setPending(true);
      setError("");
      try {
        let next: string;
        if (generateKey) {
          next = await generateKey(controller.signal);
        } else {
          await new Promise((resolve) => window.setTimeout(resolve, 760));
          if (controller.signal.aborted) return;
          const random = Math.random().toString(36).slice(2, 10);
          next = `pulse_live_${random}`;
        }
        setGeneratedKey(next);
        setCompleted((current) => ({ ...current, key: true }));
        onKeyGenerated?.(next);
        setAnnouncement("API key created");
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not create a key.");
          setAnnouncement("Could not create a key");
        }
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    };

    const onTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, items: string[], current: string, select: (id: string) => void) => {
      const index = items.indexOf(current);
      let next: string | null = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = items[(index + 1) % items.length] ?? null;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = items[(index - 1 + items.length) % items.length] ?? null;
      else if (event.key === "Home") next = items[0] ?? null;
      else if (event.key === "End") next = items[items.length - 1] ?? null;
      if (next === null) return;
      event.preventDefault();
      select(next);
      const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-tab-id="${next}"]`);
      target?.focus();
    };

    const frameworkIds = frameworks.map((item) => item.id);
    const pmIds = PACKAGE_MANAGERS.map((item) => item.id);
    const installSnippet = selected
      ? "packages" in selected.install
        ? { file: "Terminal", code: selected.install.packages[packageManager] }
        : selected.install
      : { file: "Terminal", code: "" };
    const maxInstallLines = Math.max(
      1,
      ...frameworks.map((item) =>
        "packages" in item.install
          ? Math.max(...Object.values(item.install.packages).map((code) => code.split("\n").length))
          : item.install.code.split("\n").length,
      ),
    );
    const maxKeyLines = Math.max(1, ...frameworks.map((item) => item.key.code.split("\n").length));
    const maxCodeLines = Math.max(1, ...frameworks.map((item) => item.code.code.split("\n").length));

    return (
      <section ref={ref} className={cx(styles.card, className)} aria-label={typeof title === "string" ? title : "Install snippet"}>
        <header className={styles.head}>
          <div className={styles.headText}>
            <h3 className={styles.title}>{title}</h3>
            {description ? <p className={styles.description}>{description}</p> : null}
          </div>
          {version ? <span className={styles.version}>{version}</span> : null}
        </header>

        <div
          className={styles.frameworkTabs}
          role="tablist"
          aria-label="Framework"
          onKeyDown={(event) => onTabKeyDown(event, frameworkIds, framework, setFramework)}
        >
          {frameworks.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              data-tab-id={item.id}
              aria-selected={item.id === framework}
              tabIndex={item.id === framework ? 0 : -1}
              className={styles.frameworkTab}
              onClick={() => setFramework(item.id)}
            >
              <FrameworkMark id={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <ol className={styles.steps}>
          <li className={styles.step} data-done={completed.install || undefined}>
            <div className={styles.stepRail} aria-hidden="true">
              <span className={styles.stepIcon}>{completed.install ? <Check size={14} strokeWidth={2.2} /> : <Box size={15} strokeWidth={1.75} />}</span>
              <span className={styles.stepLine} />
            </div>
            <div className={styles.stepBody}>
              <div className={styles.stepHead}>
                <div>
                  <h4 className={styles.stepTitle}>
                    Install
                    {completed.install ? <span className={styles.srOnly}>, done</span> : null}
                  </h4>
                  <p className={styles.stepDescription}>Add the SDK</p>
                </div>
              </div>
              {"packages" in (selected?.install ?? { packages: {} }) ? (
                <div
                  className={styles.pmTabs}
                  role="tablist"
                  aria-label="Package manager"
                  onKeyDown={(event) => onTabKeyDown(event, pmIds, packageManager, (id) => setPackageManager(id as InstallSnippetPackageManager))}
                >
                  {PACKAGE_MANAGERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      data-tab-id={item.id}
                      aria-selected={item.id === packageManager}
                      aria-label={item.label}
                      tabIndex={item.id === packageManager ? 0 : -1}
                      className={styles.pmTab}
                      onClick={() => setPackageManager(item.id)}
                    >
                      <PackageMark path={item.path} />
                      <span className={styles.pmLabel}>{item.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <SnippetBlock
                snippet={installSnippet}
                language="shell"
                label="Copy install command"
                keyValue={displayKey ?? keyPlaceholder}
                minLines={maxInstallLines}
                onCopied={() => markCopied("install", installSnippet.code)}
              />
              <span className={styles.rsLine} aria-hidden="true" />
            </div>
          </li>

          <li className={styles.step} data-done={completed.key || undefined}>
            <div className={styles.stepRail} aria-hidden="true">
              <span className={styles.stepIcon}>{completed.key ? <Check size={14} strokeWidth={2.2} /> : <KeyRound size={15} strokeWidth={1.75} />}</span>
              <span className={styles.stepLine} />
            </div>
            <div className={styles.stepBody}>
              <div className={styles.stepHead}>
                <div>
                  <h4 className={styles.stepTitle}>
                    Add your key
                    {completed.key ? <span className={styles.srOnly}>, done</span> : null}
                  </h4>
                  <p className={styles.stepDescription}>{displayKey ? "Key ready" : simulated ? "Demo key" : "Create a publishable key"}</p>
                </div>
                {apiKey ? null : (
                  <button
                    type="button"
                    className={styles.generate}
                    onClick={() => void makeKey()}
                    disabled={pending}
                  >
                    {pending ? (
                      <>
                        <Loader2 className={styles.spinner} size={14} strokeWidth={2} aria-hidden="true" />
                        Creating
                      </>
                    ) : error ? "Try again" : "Generate key"}
                  </button>
                )}
              </div>
              {error ? (
                <p className={styles.error} role="alert">
                  <AlertCircle size={14} strokeWidth={1.8} aria-hidden="true" />
                  {error}
                </p>
              ) : null}
              <SnippetBlock
                snippet={selected?.key ?? { file: ".env", code: "" }}
                language="shell"
                label="Copy environment variable"
                keyValue={displayKey ?? keyPlaceholder}
                minLines={maxKeyLines}
                onCopied={() => markCopied("key", selected?.key.code.replace("{{key}}", displayKey ?? keyPlaceholder) ?? "")}
              />
            </div>
          </li>

          <li className={styles.step} data-done={completed.code || undefined}>
            <div className={styles.stepRail} aria-hidden="true">
              <span className={styles.stepIcon}>{completed.code ? <Check size={14} strokeWidth={2.2} /> : <Rocket size={15} strokeWidth={1.75} />}</span>
            </div>
            <div className={styles.stepBody}>
              <div className={styles.stepHead}>
                <div>
                  <h4 className={styles.stepTitle}>
                    Ship
                    {completed.code ? <span className={styles.srOnly}>, done</span> : null}
                  </h4>
                  <p className={styles.stepDescription}>Deploy your app</p>
                </div>
              </div>
              <SnippetBlock
                snippet={selected?.code ?? { file: "app.tsx", code: "" }}
                language="tsx"
                label="Copy setup code"
                keyValue={displayKey ?? keyPlaceholder}
                minLines={maxCodeLines}
                onCopied={() => markCopied("code", selected?.code.code.replace("{{key}}", displayKey ?? keyPlaceholder) ?? "")}
              />
            </div>
          </li>
        </ol>

        <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
      </section>
    );
  },
);

export default InstallSnippet;
