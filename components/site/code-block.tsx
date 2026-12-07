"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

function useCopy(text: string) {
  const [copied, setCopied] = React.useState(false);

  const copy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }, [text]);

  return { copied, copy };
}

export function CodeBlock({ code }: { code: string }) {
  const { copied, copy } = useCopy(code);

  return (
    <div className="s-code">
      <pre><code>{code}</code></pre>
      <button type="button" className="s-code-copy" onClick={copy}>
        {copied ? (
          <>
            <Check aria-hidden="true" size={12} strokeWidth={2} />
            已复制
          </>
        ) : (
          <>
            <Copy aria-hidden="true" size={12} strokeWidth={1.75} />
            复制
          </>
        )}
      </button>
    </div>
  );
}

export function InstallCommand({ command }: { command: string }) {
  const { copied, copy } = useCopy(command);

  return (
    <div className="s-install">
      <span aria-hidden="true">$</span>
      <code>{command}</code>
      <button
        type="button"
        className="s-code-copy"
        style={{ position: "static", opacity: 1 }}
        onClick={copy}
      >
        {copied ? (
          <>
            <Check aria-hidden="true" size={12} strokeWidth={2} />
            已复制
          </>
        ) : (
          <>
            <Copy aria-hidden="true" size={12} strokeWidth={1.75} />
            复制
          </>
        )}
      </button>
    </div>
  );
}
