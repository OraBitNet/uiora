/**
 * 生成静态 registry JSON
 * ---------------------------------------------------------------------------
 * free 条目由 Nginx 从 registry.orabit.net 分发；构建前把同一份数据写入
 * public/r，让静态托管和 `npx shadcn add <url>` 也能拿到完整内容。
 *
 *   npm run registry:build   # 生成 public/r/*.json 与版本目录
 *   npm run registry:clean   # 删除 public/r
 *
 * 产物结构：
 *   public/r/<name>.json              最新版本，供 @uiora/<name> 使用
 *   public/r/<version>/<name>.json    不可变快照，可钉版本安装
 *   public/r/registry.json            最新索引
 *   public/r/<version>/registry.json  版本索引
 *   public/r/catalog.json             全量元数据，不含源码
 *   public/r/manifest.json            最新版本清单（含文件哈希）
 *   public/r/<version>/manifest.json  版本清单
 *
 * 公开产物只允许 free 条目。Pro 源码由私有仓库构建，通过 UIORA_PRO_BUILD=1 输出，
 * 避免任何一次误发布把付费内容带进公开目录。
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { registry, kindOf, statusOf, tierOf } from "../registry/registry.ts";
import { extractSignature } from "./lib/signatures.mjs";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "r");
const REGISTRY_ROOT = path.join(ROOT, "registry");
const PRO_BUILD = process.env.UIORA_PRO_BUILD === "1";

if (process.argv.includes("--clean")) {
  await rm(OUT, { recursive: true, force: true });
  await rm(path.join(PUBLIC, "preview"), { recursive: true, force: true });
  await rm(path.join(PUBLIC, "llms.txt"), { force: true });
  console.log("Registry clean: public/r 与 public/preview 已删除，开发环境使用动态路由。");
  process.exit(0);
}

const packageJson = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
const VERSION = process.env.UIORA_VERSION ?? packageJson.version;
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(VERSION)) {
  throw new Error(`版本号不合法：${VERSION}`);
}

const proItems = registry.filter((item) => tierOf(item) === "pro");
if (!PRO_BUILD && proItems.length > 0) {
  throw new Error(
    `公开产物不允许包含 Pro 条目（${proItems.map((item) => item.name).join("、")}）。` +
      "Pro 源码请在 uiora-pro 仓库以 UIORA_PRO_BUILD=1 构建。",
  );
}
if (PRO_BUILD && registry.length > 0 && proItems.length !== registry.length) {
  throw new Error("UIORA_PRO_BUILD=1 的产物必须全部为 pro 条目，请检查私有仓库的 registry。");
}

const VERSION_DIR = path.join(OUT, VERSION);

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

function indexItem(item) {
  return {
    name: item.name,
    type: item.type,
    kind: kindOf(item),
    tier: tierOf(item),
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

function catalogItem(item) {
  return {
    name: item.name,
    kind: kindOf(item),
    tier: tierOf(item),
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
    version: VERSION,
  };
}

async function writeJson(file, payload) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(payload, null, 2)}\n`);
}

await mkdir(OUT, { recursive: true });
await mkdir(VERSION_DIR, { recursive: true });

const items = [];
const signatures = {};
for (const item of registry) {
  const files = await inlineFiles(item);
  const payload = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    kind: kindOf(item),
    tier: tierOf(item),
    title: item.title,
    description: item.description,
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    files,
  };

  const serialized = `${JSON.stringify(payload, null, 2)}\n`;
  await writeFile(path.join(OUT, `${item.name}.json`), serialized);
  await writeFile(path.join(VERSION_DIR, `${item.name}.json`), serialized);

  items.push({
    name: item.name,
    kind: kindOf(item),
    tier: tierOf(item),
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
  version: VERSION,
  items: registry.map(indexItem),
};
await writeJson(path.join(OUT, "registry.json"), index);
await writeJson(path.join(VERSION_DIR, "registry.json"), index);

await writeJson(path.join(OUT, "catalog.json"), {
  name: "uiora",
  version: VERSION,
  items: registry.map(catalogItem),
});

const manifest = {
  name: "uiora",
  version: VERSION,
  generatedAt: new Date().toISOString(),
  itemCount: registry.length,
  items,
};
await writeJson(path.join(OUT, "manifest.json"), manifest);
await writeJson(path.join(VERSION_DIR, "manifest.json"), manifest);

// Props 签名快照：发布时固化，供 diff-release 对比删除字段与类型收窄。
const signaturePayload = {
  name: "uiora",
  version: VERSION,
  generatedAt: new Date().toISOString(),
  items: signatures,
};
await writeJson(path.join(OUT, "signatures.json"), signaturePayload);
await writeJson(path.join(VERSION_DIR, "signatures.json"), signaturePayload);

// Changelog 的唯一事实来源是 releases/<version>.json，随产物发布给站点消费。
const releasesDir = path.join(ROOT, "releases");
const releases = [];

try {
  for (const file of (await readdir(releasesDir)).filter((name) => name.endsWith(".json"))) {
    const release = JSON.parse(await readFile(path.join(releasesDir, file), "utf8"));
    release.changes = (release.changes ?? []).map((change) => ({
      ...change,
      files: change.files ?? [],
    }));
    release.changedFiles =
      release.changedFiles ??
      [...new Set(release.changes.flatMap((change) => change.files))].sort();
    // contentHash 是发布时由 diff-release 写入的不可变快照。版本目录会随当前
    // 源码重建，绝不能用它反推历史哈希；未固化的旧版本保持 null。
    release.contentHash = release.contentHash ?? null;
    if (release.contentHash !== null && !/^[a-f0-9]{64}$/.test(release.contentHash)) {
      throw new Error(`releases/${file} 的 contentHash 必须是 64 位 sha256 或 null。`);
    }
    releases.push(release);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
releases.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
await writeJson(path.join(OUT, "changelog.json"), { name: "uiora", releases });

// uiora-web 不再检出本仓库，只从线上产物构建。registry.ts（类型、category、
// whenToUse）不是 shadcn item，单独随产物发布，供站点还原成 TS 源码。
await writeJson(path.join(OUT, "registry-meta.json"), {
  generatedAt: new Date().toISOString(),
  version: VERSION,
  itemNames: registry.map((item) => item.name),
  registrySource: await readFile(path.join(REGISTRY_ROOT, "registry.ts"), "utf8"),
});

// 分发域名把 public 映射到站点根，所以 llms.txt 放在 public 根：
// registry.orabit.net/llms.txt；组件条目仍在 /r/*.json。
// 只列 free 条目：Pro 的源码与安装命令只在授权通道出现。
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

const freeItems = registry.filter((item) => tierOf(item) === "free");
const presentCategories = [...new Set(freeItems.map((item) => item.category))];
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
  `- Pinned version ${VERSION}: https://registry.orabit.net/r/${VERSION}/registry.json`,
  "- Documentation: https://ui.orabit.net",
  "",
];
for (const category of orderedCategories) {
  const itemsInCategory = freeItems.filter((item) => item.category === category);
  llms.push(`## ${CATEGORY_LABELS[category]}`, "");
  for (const item of itemsInCategory) {
    llms.push(`- [${item.title}](/r/${item.name}.json)`);
  }
  llms.push("");
}
await writeFile(path.join(PUBLIC, "llms.txt"), llms.join("\n"));

console.log(
  `Registry built: ${registry.length} items → public/r (version ${VERSION}, ${freeItems.length} free)`,
);
