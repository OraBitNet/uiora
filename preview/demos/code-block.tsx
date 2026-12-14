/**
 * CodeBlock 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { CodeBlock } from "../../registry/uiora/code-block/code-block";

const source = `type RetryOptions = {
  attempts?: number;
  delayMs?: number;
};

export async function fetchWithRetry<T>(url: string, options: RetryOptions = {}): Promise<T> {
  const { attempts = 3, delayMs = 400 } = options;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) return (await response.json()) as T;
    if (attempt === attempts) throw new Error(\`Request failed with \${response.status}\`);
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  throw new Error("Unreachable");
}`;

export function RetryCodeBlock() {
  return <CodeBlock code={source} filename="hello.ts" language="ts" maxLines={12} />;
}
