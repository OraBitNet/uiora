/**
 * 生成静态 registry JSON
 * ---------------------------------------------------------------------------
 * public/r 发布到 registry.orabit.net，供 @uiora 安装和文档站同步。
 *
 *   npm run registry:build   # 生成 public/r/*.json 最新产物
 *   npm run registry:clean   # 删除 public/r
 *
 * 产物结构：
 *   public/r/<name>.json              最新产物，供 @uiora/<name> 使用
 *   public/r/registry.json            最新索引
 *   public/r/catalog.json             全量元数据，不含源码
 *   public/r/manifest.json            最新清单（含文件哈希）
 *
 * 所有条目都属于同一个公开 registry；接入契约随 catalog 发布，源码仍只通过
 * 各条目的 registry JSON 分发。
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  KIND_ORDER,
  RESERVED_NAMES,
  kindCounts,
  libraryItems,
  registry,
} from "../registry/registry.ts";
import { extractSignature } from "./lib/signatures.mjs";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "r");
const REGISTRY_ROOT = path.join(ROOT, "registry");

if (process.argv.includes("--clean")) {
  await rm(OUT, { recursive: true, force: true });
  await rm(path.join(PUBLIC, "preview"), { recursive: true, force: true });
  await rm(path.join(PUBLIC, "llms.txt"), { force: true });
  console.log("已清理 registry、预览与 llms.txt 产物。");
  process.exit(0);
}

async function inlineFiles(item) {
  return Promise.all(
    item.files.map(async (file) => {
      const content = await readFile(
        path.join(REGISTRY_ROOT, file.path.replace(/^registry[\\/]/, "")),
        "utf8",
      );
      return {
        path: file.path,
        target: file.target,
        type: file.type,
        content,
        sha256: createHash("sha256").update(content).digest("hex"),
      };
    }),
  );
}

async function contractOf(item) {
  if (!item.contract) return null;
  const file = path.resolve(ROOT, item.contract);
  if (!file.startsWith(`${ROOT}${path.sep}`)) {
    throw new Error(`${item.name}: contract 路径必须位于仓库内（${item.contract}）`);
  }
  return JSON.parse(await readFile(file, "utf8"));
}

function indexItem(item) {
  return {
    name: item.name,
    type: item.type,
    kind: item.kind,
    status: item.status,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    registryDependencies: item.registryDependencies,
    files: item.files.map(({ path: filePath, target, type }) => ({
      path: filePath,
      target,
      type,
    })),
  };
}

function catalogItem(item, contract) {
  return {
    name: item.name,
    kind: item.kind,
    status: item.status,
    type: item.type,
    title: item.title,
    description: item.description,
    descriptionZh: item.descriptionZh,
    whenToUse: item.whenToUse,
    whenToUseZh: item.whenToUseZh,
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    sampleData: item.sampleData ?? [],
    contract,
  };
}

async function writeJson(file, payload) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(payload, null, 2)}\n`);
}

await mkdir(OUT, { recursive: true });

// 滚动发布只保留最新产物；清掉旧版本目录，避免历史快照继续被部署。
for (const entry of await readdir(OUT, { withFileTypes: true })) {
  if (entry.isDirectory() && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(entry.name)) {
    await rm(path.join(OUT, entry.name), { recursive: true, force: true });
  }
}

const items = [];
const catalogItems = [];
const signatures = {};
for (const item of registry) {
  const files = await inlineFiles(item);
  const contract = await contractOf(item);
  catalogItems.push(catalogItem(item, contract));
  const payload = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    kind: item.kind,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    files,
  };

  const serialized = `${JSON.stringify(payload, null, 2)}\n`;
  await writeFile(path.join(OUT, `${item.name}.json`), serialized);

  items.push({
    name: item.name,
    kind: item.kind,
    status: item.status,
    files: files.map(({ path: filePath, target, sha256 }) => ({
      path: filePath,
      target,
      sha256,
    })),
  });

  signatures[item.name] = extractSignature(files, item.name);
}

const index = {
  name: "uiora",
  homepage: "https://ui.orabit.net",
  items: registry.map(indexItem),
};
await writeJson(path.join(OUT, "registry.json"), index);

await writeJson(path.join(OUT, "catalog.json"), {
  name: "uiora",
  counts: {
    total: libraryItems.length,
    ...kindCounts,
  },
  items: catalogItems,
});

const manifest = {
  name: "uiora",
  generatedAt: new Date().toISOString(),
  itemCount: registry.length,
  libraryCount: libraryItems.length,
  kindCounts,
  items,
};
await writeJson(path.join(OUT, "manifest.json"), manifest);

// Props 签名快照：发布时固化，供 diff-release 对比删除字段与类型收窄。
const signaturePayload = {
  name: "uiora",
  generatedAt: new Date().toISOString(),
  items: signatures,
};
await writeJson(path.join(OUT, "signatures.json"), signaturePayload);

// Changelog 的唯一事实来源是 releases/<date>.json，随产物发布给站点消费。
const releasesDir = path.join(ROOT, "releases");
const releases = [];

try {
  for (const file of (await readdir(releasesDir)).filter((name) => name.endsWith(".json"))) {
    const release = JSON.parse(await readFile(path.join(releasesDir, file), "utf8"));
    release.id = release.id ?? release.date ?? file.replace(/\.json$/, "");
    release.date = release.date ?? release.id;
    delete release.version;
    release.changes = (release.changes ?? []).map((change) => ({
      ...change,
      files: change.files ?? [],
    }));
    release.changedFiles =
      release.changedFiles ??
      [...new Set(release.changes.flatMap((change) => change.files))].sort();
    // contentHash 是发布时写入的不可变快照；未固化的旧记录保持 null。
    release.contentHash = release.contentHash ?? null;
    if (release.contentHash !== null && !/^[a-f0-9]{64}$/.test(release.contentHash)) {
      throw new Error(`releases/${file} 的 contentHash 必须是 64 位 sha256 或 null。`);
    }
    releases.push(release);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
releases.sort((a, b) => String(b.date).localeCompare(String(a.date)));
await writeJson(path.join(OUT, "changelog.json"), { name: "uiora", releases });

// 旧版消费者将 registrySource 单独保存为 registry.ts，快照必须自包含。
const core = await readFile(path.join(REGISTRY_ROOT, "core.ts"), "utf8");
await writeJson(path.join(OUT, "registry-meta.json"), {
  generatedAt: new Date().toISOString(),
  itemNames: registry.map((item) => item.name),
  itemCount: registry.length,
  libraryCount: libraryItems.length,
  kindCounts,
  registrySource: [
    core,
    `export const registry: RegistryItem[] = ${JSON.stringify(registry, null, 2)};`,
    "export const { getRegistryItem, componentItems, libraryItems, kindCounts } = registryViews(registry);",
    "",
  ].join("\n"),
});

// 只清理已下架的 shadcn 条目，保留独立发布的索引与其他文件。
const published = new Set(registry.map((item) => `${item.name}.json`));
for (const entry of await readdir(OUT, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".json") || published.has(entry.name)) continue;
  if (RESERVED_NAMES.has(path.basename(entry.name, ".json"))) continue;
  const file = path.join(OUT, entry.name);
  const data = JSON.parse(await readFile(file, "utf8"));
  if (
    data.$schema === "https://ui.shadcn.com/schema/registry-item.json" &&
    entry.name === `${data.name}.json`
  ) {
    await rm(file);
  }
}

const titles = { component: "Components", block: "Blocks", screen: "Screens", ai: "AI" };
const quantity = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;
const llms = [
  "# uiora registry",
  "",
  "> uiora is a React component library distributed as a shadcn registry.",
  '> In components.json, set registries["@uiora"] to "https://registry.orabit.net/r/{name}.json".',
  "> Run `npx shadcn@latest add @uiora/foundation` once and import `@/components/uiora/foundation.css`.",
  "> Install items with `npx shadcn@latest add @uiora/<name>`.",
  `> Library: ${quantity(kindCounts.component, "component")}, ${quantity(kindCounts.block, "block")}, ${quantity(kindCounts.screen, "screen")}, ${quantity(kindCounts.ai, "AI item", "AI items")}.`,
  "",
  `- Full index (descriptions, dependencies, files): https://registry.orabit.net/r/registry.json`,
  `- Catalog (metadata only, no source): https://registry.orabit.net/r/catalog.json`,
  "- Documentation: https://ui.orabit.net",
  "",
];
for (const kind of KIND_ORDER) {
  const items = libraryItems.filter((item) => item.kind === kind);
  llms.push(`## ${titles[kind]} (${kindCounts[kind]})`, "");
  if (!items.length) llms.push("No items yet.");
  for (const item of items) {
    llms.push(`- [${item.title}](/r/${item.name}.json)`);
  }
  llms.push("");
}
await writeFile(path.join(PUBLIC, "llms.txt"), llms.join("\n"));

console.log(`Registry built: ${registry.length} items → public/r`);
console.log(
  `Library counts: ${quantity(kindCounts.component, "component")} · ${quantity(kindCounts.block, "block")} · ${quantity(kindCounts.screen, "screen")} · ${quantity(kindCounts.ai, "AI item", "AI items")} · ${libraryItems.length} browsable · ${registry.length - libraryItems.length} assets`,
);
