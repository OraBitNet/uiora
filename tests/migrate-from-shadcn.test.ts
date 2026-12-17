import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO_ROOT, "scripts", "migrate-from-shadcn.mjs");
const tempDirs: string[] = [];

interface MigrationReport {
  scannedFiles: number;
  summary: {
    filesWithShadcnImports: number;
    importsFound: number;
    replaceableImports: number;
    manualImports: number;
    manualComponents: number;
    styleWarnings: number;
    unresolvedImports: number;
    filesWritten: number;
  };
  imports: Array<{
    file: string;
    line: number;
    specifier: string;
    component: string;
    action: "replace" | "manual";
    replacement: string | null;
    reasons: string[];
  }>;
  manualComponents: Array<{ component: string; suggestedTarget: string | null }>;
  styleWarnings: Array<{ kind: string; classes: string[] }>;
  unresolvedImports: Array<{ component: string }>;
}

async function makeFixture(source: string) {
  const root = await mkdtemp(path.join(tmpdir(), "uiora-migrate-"));
  tempDirs.push(root);
  await mkdir(path.join(root, "src"), { recursive: true });
  await writeFile(path.join(root, "src", "example.tsx"), source);
  return root;
}

function runCli(root: string, args: string[] = []): MigrationReport {
  const stdout = execFileSync(
    process.execPath,
    [SCRIPT, root, "--json", ...args],
    { cwd: REPO_ROOT, encoding: "utf8" },
  );
  return JSON.parse(stdout) as MigrationReport;
}

const MIXED_SOURCE = `import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export function Example() {
  return (
    <div className="flex gap-2 bg-background p-4">
      <Button variant="default">Go</Button>
      <Card><CardHeader><CardTitle>Hi</CardTitle></CardHeader></Card>
      <Input placeholder="x" />
      <Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="a">A</SelectItem></SelectContent></Select>
      <Switch />
    </div>
  );
}
`;

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("migrate-from-shadcn", () => {
  it("reports replaceable and manual imports without writing in dry-run mode", async () => {
    const root = await makeFixture(MIXED_SOURCE);
    const report = runCli(root);

    expect(report.summary.filesWithShadcnImports).toBe(1);
    expect(report.summary.importsFound).toBe(5);
    expect(report.summary.replaceableImports).toBe(3);
    expect(report.summary.manualImports).toBe(2);
    expect(report.summary.filesWritten).toBe(0);

    const button = report.imports.find((entry) => entry.component === "button");
    expect(button?.action).toBe("replace");
    expect(button?.replacement).toBe("@/components/uiora/button/button");

    expect(report.manualComponents.map((entry) => entry.component).sort()).toEqual([
      "card",
      "select",
    ]);
    expect(report.styleWarnings.some((warning) => warning.kind === "tailwind")).toBe(true);
    expect(
      report.styleWarnings.some((warning) => warning.classes.includes("bg-background")),
    ).toBe(true);

    const source = await readFile(path.join(root, "src", "example.tsx"), "utf8");
    expect(source).toContain('from "@/components/ui/button"');
  });

  it("rewrites only safe import specifiers when --write is set", async () => {
    const root = await makeFixture(MIXED_SOURCE);
    const report = runCli(root, ["--write"]);

    expect(report.summary.filesWritten).toBe(1);
    const source = await readFile(path.join(root, "src", "example.tsx"), "utf8");
    expect(source).toContain('from "@/components/uiora/button/button"');
    expect(source).toContain('from "@/components/uiora/input/input"');
    expect(source).toContain('from "@/components/uiora/switch/switch"');
    expect(source).toContain('from "@/components/ui/card"');
    expect(source).toContain('from "@/components/ui/select"');
    expect(source).toContain('variant="default"');
  });

  it("handles type imports, namespace imports, and missing named exports", async () => {
    const root = await makeFixture(`import type { ButtonProps } from "@/components/ui/button";
import { Button, buttonVariants } from "@/components/ui/button";
import * as DialogAll from "@/components/ui/dialog";

export type Props = ButtonProps;
export const parts = { Button, buttonVariants, DialogAll };
`);
    const report = runCli(root);

    const [typeImport, valueImport, namespaceImport] = report.imports;
    expect(typeImport?.action).toBe("replace");
    expect(valueImport?.action).toBe("manual");
    expect(valueImport?.reasons[0]).toContain("buttonVariants");
    expect(namespaceImport?.action).toBe("manual");
    expect(namespaceImport?.reasons[0]).toContain("does not export");
  });

  it("leaves files with no shadcn imports untouched", async () => {
    const root = await makeFixture(`import { Button } from "@/components/uiora/button/button";

export const value = Button;
`);
    const report = runCli(root, ["--write"]);

    expect(report.summary.importsFound).toBe(0);
    expect(report.summary.filesWritten).toBe(0);
  });
});
