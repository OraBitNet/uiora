/** npm run check:artifacts 在 registry:build 和 preview:build 后运行。 */
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { kindCounts, libraryItems, registry } from "../registry/registry.ts";

const OUT = path.resolve("public/r");
const PREVIEW = path.resolve("public/preview");
const problems = [];

async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

function compare(label, actual, expected) {
  if (!isDeepStrictEqual(actual, expected)) problems.push(`${label} 与注册表不一致`);
}

function checkFields(label, entry) {
  for (const field of ["category", "tier"]) {
    if (Object.hasOwn(entry, field)) problems.push(`${label} 含已移除字段 ${field}`);
  }
}

const index = await readJson(path.join(OUT, "registry.json"));
const catalog = await readJson(path.join(OUT, "catalog.json"));
const manifest = await readJson(path.join(OUT, "manifest.json"));
const meta = await readJson(path.join(OUT, "registry-meta.json"));
const signatures = await readJson(path.join(OUT, "signatures.json"));
const preview = await readJson(path.join(PREVIEW, "index.json"));
const names = registry.map((item) => item.name);
const visibleNames = libraryItems.map((item) => item.name);

compare("registry 文档站", index.homepage, "https://ui.orabit.net");
const published = await readdir(OUT);
const expectedFiles = [
  ...names.map((name) => `${name}.json`),
  "registry.json", "catalog.json", "registry-meta.json", "manifest.json", "signatures.json", "changelog.json",
];
compare("公开分发文件", published.sort(), expectedFiles.sort());
const changelog = await readJson(path.join(OUT, "changelog.json"));
for (const release of changelog.releases) {
  checkFields(release.id, release);
  for (const change of release.changes) {
    checkFields(`${release.id}/${change.item}`, change);
    if (change.action === "reinstall" && !names.includes(change.item)) {
      problems.push(`更新记录引用了无法安装的条目 ${change.item}`);
    }
  }
}

for (const [label, data] of Object.entries({ index, catalog, manifest, meta, signatures, preview })) {
  checkFields(label, data);
}
for (const [label, data] of Object.entries({ index, catalog, manifest })) {
  compare(`${label} 条目及顺序`, data.items.map((item) => item.name), names);
}
compare("manifest 条目数", manifest.itemCount, names.length);
compare("registry-meta 条目", meta.itemNames, names);
if (!meta.registrySource.includes(JSON.stringify(registry, null, 2)) || /^import /m.test(meta.registrySource)) {
  problems.push("registry-meta 快照必须内联完整注册表并可独立加载");
}
const llms = await readFile("public/llms.txt", "utf8");
for (const file of ["public/llms.txt", "public/index.html", "README.md", "README.en.md"]) {
  const text = file === "public/llms.txt" ? llms : await readFile(file, "utf8");
  if (
    !text.includes("https://registry.orabit.net/r/{name}.json") ||
    !text.includes("npx shadcn@latest add @uiora/foundation") ||
    /shadcn(?:@latest)? add (?!@uiora\/)/.test(text)
  ) {
    problems.push(`${file} 必须引导用户先登记 @uiora，再按安装名添加条目`);
  }
  for (const [, name] of text.matchAll(/@uiora\/([a-z0-9-]+)/g)) {
    if (!names.includes(name)) problems.push(`${file} 引用了未知安装名 ${name}`);
  }
}
const links = [...llms.matchAll(/\]\(\/r\/([a-z0-9-]+)\.json\)/g)].map((match) => match[1]);
compare("llms.txt 可浏览条目", links, visibleNames);
compare("签名条目", Object.keys(signatures.items).sort(), [...names].sort());
compare("预览条目数", preview.count, visibleNames.length);
compare("预览索引", Object.keys(preview.items), visibleNames);

for (const [position, item] of registry.entries()) {
  const { name, kind, type, status, files } = item;
  const indexed = index.items[position];
  const details = catalog.items[position];
  const entry = manifest.items[position];
  if (!indexed || !details || !entry) continue;
  const payload = await readJson(path.join(OUT, `${name}.json`));
  for (const [label, data] of Object.entries({ indexed, details, entry, payload })) {
    checkFields(`${name} (${label})`, data);
    compare(`${name} (${label}) kind`, data.kind, kind);
  }
  compare(`${name}.json 名称`, payload.name, name);
  for (const data of [indexed, details, payload]) {
    compare(`${name} type`, data.type, type);
    compare(`${name} title`, data.title, item.title);
    compare(`${name} description`, data.description, item.description);
    compare(`${name} dependencies`, data.dependencies ?? [], item.dependencies ?? []);
    compare(`${name} registryDependencies`, data.registryDependencies ?? [], item.registryDependencies ?? []);
  }
  compare(`${name} status`, [indexed.status, details.status, entry.status], [status, status, status]);
  if ("files" in details || "content" in details) problems.push(`catalog.json 中 ${name} 含源码字段`);
  for (const key of ["descriptionZh", "whenToUse", "whenToUseZh"]) {
    compare(`${name} ${key}`, details[key], item[key]);
  }
  compare(`${name} 接入契约`, details.contract, item.contract ? await readJson(item.contract) : null);
  compare(`${name} 示例数据`, details.sampleData, item.sampleData ?? []);
  compare(`${name} 索引文件`, indexed.files, files);
  compare(`${name} 分发文件数`, payload.files.length, files.length);
  compare(`${name} 清单文件数`, entry.files.length, files.length);
  for (const [i, file] of files.entries()) {
    const actual = payload.files[i];
    if (!actual) continue;
    const { content, sha256, ...descriptor } = actual;
    compare(`${name} 安装路径`, descriptor, file);
    const source = await readFile(file.path, "utf8");
    const hash = createHash("sha256").update(source).digest("hex");
    if (content !== source || sha256 !== hash) problems.push(`${name}: ${file.path} 与源码不一致`);
    compare(`${name} 清单 ${file.path}`, entry.files[i], {
      path: file.path, target: file.target, sha256: hash,
    });
  }
}

for (const item of libraryItems) {
  const entry = preview.items[item.name];
  if (!entry) continue;
  checkFields(`预览 ${item.name}`, entry);
  compare(`${item.name} 预览类型`, entry.kind, item.kind);
  compare(`${item.name} 预览入口`, entry.entry, `${item.name}.js`);
  const strategy = item.preview?.strategy ?? (item.kind === "screen" ? "screen" : "inline");
  compare(`${item.name} 预览策略`, entry.strategy, strategy);
  for (const file of [entry.entry, ...entry.css]) {
    if (!(await stat(path.join(PREVIEW, file))).isFile()) problems.push(`缺少预览文件 ${file}`);
  }
}

if (problems.length > 0) {
  console.error(`公开产物校验失败：\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
  process.exit(1);
}
console.log(
  `公开产物 OK：${names.length} 个条目，${visibleNames.length} 个预览（${kindCounts.component} 组件 / ${kindCounts.block} 区块 / ${kindCounts.screen} 屏幕 / ${kindCounts.ai} AI），文件和哈希与源码一致。`,
);
