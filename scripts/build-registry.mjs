/**
 * 生成静态 registry JSON
 * ---------------------------------------------------------------------------
 * 条目由 Nginx 从 registry.orabit.net 分发；构建前把同一份数据写入
 * public/r，让静态托管和 `npx shadcn add <url>` 也能拿到完整内容。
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
import { registry, kindOf, statusOf } from "../registry/registry.ts";
import { extractSignature } from "./lib/signatures.mjs";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "r");
const REGISTRY_ROOT = path.join(ROOT, "registry");

if (process.argv.includes("--clean")) {
  await rm(OUT, { recursive: true, force: true });
  await rm(path.join(PUBLIC, "preview"), { recursive: true, force: true });
  await rm(path.join(PUBLIC, "llms.txt"), { force: true });
  console.log("Registry clean: public/r 与 public/preview 已删除，开发环境使用动态路由。");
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
    kind: kindOf(item),
    status: statusOf(item),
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
    kind: kindOf(item),
    status: statusOf(item),
    type: item.type,
    category: item.category,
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
    kind: kindOf(item),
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
    kind: kindOf(item),
    status: statusOf(item),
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
  items: catalogItems,
});

const manifest = {
  name: "uiora",
  generatedAt: new Date().toISOString(),
  itemCount: registry.length,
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
      tier: undefined,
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

// uiora-web 不再检出本仓库，只从线上产物构建。registry.ts（类型、category、
// whenToUse）不是 shadcn item，单独随产物发布，供站点还原成 TS 源码。
await writeJson(path.join(OUT, "registry-meta.json"), {
  generatedAt: new Date().toISOString(),
  itemNames: registry.map((item) => item.name),
  registrySource: await readFile(path.join(REGISTRY_ROOT, "registry.ts"), "utf8"),
});

// 分发域名把 public 映射到站点根，所以 llms.txt 放在 public 根：
// registry.orabit.net/llms.txt；组件条目仍在 /r/*.json。
const CATEGORY_LABELS = {
  基础: "Foundation",
  按钮: "Buttons",
  手势: "Gestures",
  选择: "Selection",
  选择器: "Pickers",
  滑块: "Sliders",
  开关: "Toggles",
  菜单: "Menus",
  文本输入: "Text input",
  编辑: "Editing",
  导航: "Navigation",
  应用外壳: "App shell",
  展开: "Disclosure",
  卡片: "Cards",
  浮层: "Overlays",
  消息: "Feedback",
  进度: "Progress",
  图表: "Charts",
  头像: "Identity",
  表格: "Tables",
  活动: "Activity",
  媒体: "Media",
  文本效果: "Text effects",
  认证: "Auth",
  设置: "Settings",
};

const presentCategories = [...new Set(registry.map((item) => item.category))];
const missingLabels = presentCategories.filter(
  (category) => !(category in CATEGORY_LABELS),
);
if (missingLabels.length > 0) {
  throw new Error(
    `llms.txt: 分类「${missingLabels.join("、")}」在 registry 中出现，但 CATEGORY_LABELS 缺少英文标题，请补充后再构建。`,
  );
}
const orderedCategories = Object.keys(CATEGORY_LABELS).filter((category) =>
  presentCategories.includes(category),
);

const llms = [
  "# uiora registry",
  "",
  "> uiora is a React component library distributed as a shadcn registry.",
  "> Each component endpoint returns a complete registry item JSON that can be",
  "> installed with `npx shadcn@latest add <url>`.",
  "",
  `- Full index (descriptions, dependencies, files): https://registry.orabit.net/r/registry.json`,
  `- Catalog (metadata only, no source): https://registry.orabit.net/r/catalog.json`,
  "- Documentation: https://ui.orabit.net",
  "",
];
for (const category of orderedCategories) {
  const itemsInCategory = registry.filter((item) => item.category === category);
  llms.push(`## ${CATEGORY_LABELS[category]}`, "");
  for (const item of itemsInCategory) {
    llms.push(`- [${item.title}](/r/${item.name}.json)`);
  }
  llms.push("");
}
await writeFile(path.join(PUBLIC, "llms.txt"), llms.join("\n"));

console.log(`Registry built: ${registry.length} items → public/r`);
