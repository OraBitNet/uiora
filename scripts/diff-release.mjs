/**
 * 版本差异 → Changelog 草稿
 * ---------------------------------------------------------------------------
 * 对比两个已构建的版本目录（public/r/<version>/），生成 releases/<to>.draft.json。
 * 机器负责找出新增、移除、文件变更与 Props 签名不兼容；summary 与文案由人补充。
 *
 *   node scripts/diff-release.mjs --from 0.1.0 --to 0.2.0
 *   node scripts/diff-release.mjs --from 0.1.0 --to 0.2.0 --stdout
 *
 * 退出码：0 生成成功；1 参数或产物缺失。
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { manifestHash } from "./lib/manifest-hash.mjs";
import { extractSignature } from "./lib/signatures.mjs";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "r");
const RELEASES = path.join(ROOT, "releases");

function readArg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : null;
}

const fromVersion = readArg("from");
const toVersion = readArg("to");
const toStdout = process.argv.includes("--stdout");

if (!fromVersion || !toVersion) {
  console.error("用法：node scripts/diff-release.mjs --from <version> --to <version> [--stdout]");
  process.exit(1);
}

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function readJson(file, label) {
  if (!(await exists(file))) {
    console.error(`缺少 ${label}：${path.relative(ROOT, file)}。请先运行 npm run registry:build。`);
    process.exit(1);
  }
  return JSON.parse(await readFile(file, "utf8"));
}

const fromDir = path.join(OUT, fromVersion);
const toDir = path.join(OUT, toVersion);
const [fromRegistry, toRegistry, fromManifest, toManifest, catalog] = await Promise.all([
  readJson(path.join(fromDir, "registry.json"), `${fromVersion} registry`),
  readJson(path.join(toDir, "registry.json"), `${toVersion} registry`),
  readJson(path.join(fromDir, "manifest.json"), `${fromVersion} manifest`),
  readJson(path.join(toDir, "manifest.json"), `${toVersion} manifest`),
  readJson(path.join(OUT, "catalog.json"), "catalog"),
]);

const catalogByName = new Map((catalog.items ?? []).map((item) => [item.name, item]));

async function loadSignatures(dir, manifest) {
  const file = path.join(dir, "signatures.json");
  if (await exists(file)) return JSON.parse(await readFile(file, "utf8")).items ?? {};
  // 兼容旧产物：从各 item JSON 的源码实时提取。
  const signatures = {};
  for (const entry of manifest.items ?? []) {
    const itemFile = path.join(dir, `${entry.name}.json`);
    if (!(await exists(itemFile))) continue;
    const payload = JSON.parse(await readFile(itemFile, "utf8"));
    signatures[entry.name] = extractSignature(payload.files ?? [], entry.name);
  }
  return signatures;
}

const [fromSignatures, toSignatures] = await Promise.all([
  loadSignatures(fromDir, fromManifest),
  loadSignatures(toDir, toManifest),
]);

const KIND_LABEL = { component: "组件", special: "Special", block: "区块", screen: "整屏" };

function literalValues(type) {
  return [...type.matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
}

/** 判断新类型是否比旧类型更窄（删除联合成员、把 string 收成字面量）。 */
function isNarrowing(oldType, newType) {
  const oldNormalized = oldType.replace(/\s+/g, " ").trim();
  const newNormalized = newType.replace(/\s+/g, " ").trim();
  if (oldNormalized === newNormalized) return false;

  const oldLiterals = literalValues(oldNormalized);
  const newLiterals = literalValues(newNormalized);
  if (oldLiterals.length > 0 && newLiterals.length > 0) {
    const oldSet = new Set(oldLiterals);
    if (newLiterals.every((value) => oldSet.has(value)) && newLiterals.length < oldLiterals.length) {
      return true;
    }
  }
  if (newLiterals.length > 0 && /\b(string|number|boolean)\b/.test(oldNormalized)) {
    return true;
  }
  // 旧类型是命名别名（如 ButtonVariant）、新类型是字面量联合，视为收窄。
  if (/^[A-Za-z_$][\w$]*$/.test(oldNormalized) && newLiterals.length > 0) {
    return true;
  }
  if (newNormalized.includes("undefined") && !oldNormalized.includes("undefined")) return false;
  if (/\b(string|number|boolean)\b/.test(oldNormalized) && !/\b(string|number|boolean)\b/.test(newNormalized)) {
    return true;
  }
  return false;
}

function diffSignature(oldSignature, newSignature) {
  if (!oldSignature || !newSignature) return [];
  const oldMembers = new Map((oldSignature.members ?? []).map((member) => [member.name, member]));
  const newMembers = new Map((newSignature.members ?? []).map((member) => [member.name, member]));
  const reasons = [];

  for (const [name, oldMember] of oldMembers) {
    const newMember = newMembers.get(name);
    if (!newMember) {
      reasons.push(`删除属性 \`${name}\``);
      continue;
    }
    if (oldMember.optional && !newMember.optional) {
      reasons.push(`属性 \`${name}\` 由可选改为必填`);
    }
    if (isNarrowing(oldMember.type, newMember.type)) {
      reasons.push(`属性 \`${name}\` 类型收窄：${oldMember.type} → ${newMember.type}`);
    }
  }

  const addedRequired = [...newMembers.values()].filter(
    (member) => !member.optional && !oldMembers.has(member.name),
  );
  for (const member of addedRequired) {
    reasons.push(`新增必填属性 \`${member.name}\``);
  }
  return reasons;
}

function fileChanges(oldItem, newItem) {
  const oldFiles = new Map((oldItem?.files ?? []).map((file) => [file.path, file.sha256]));
  const newFiles = new Map((newItem?.files ?? []).map((file) => [file.path, file.sha256]));
  const changed = [];
  for (const [file, hash] of newFiles) {
    if (oldFiles.get(file) !== hash) changed.push(file);
  }
  for (const file of oldFiles.keys()) {
    if (!newFiles.has(file)) changed.push(`${file}（删除）`);
  }
  return changed;
}

const fromItems = new Map((fromRegistry.items ?? []).map((item) => [item.name, item]));
const toItems = new Map((toRegistry.items ?? []).map((item) => [item.name, item]));
const fromManifestItems = new Map((fromManifest.items ?? []).map((item) => [item.name, item]));
const toManifestItems = new Map((toManifest.items ?? []).map((item) => [item.name, item]));

const names = [...new Set([...fromItems.keys(), ...toItems.keys()])].sort();
const changes = [];

for (const name of names) {
  const before = fromItems.get(name);
  const after = toItems.get(name);
  const meta = catalogByName.get(name) ?? after ?? before;
  const title = meta?.title ?? name;
  const kind = meta?.kind ?? after?.kind ?? before?.kind ?? "component";
  const tier = meta?.tier ?? after?.tier ?? before?.tier ?? "free";

  if (!before && after) {
    const files = (toManifestItems.get(name)?.files ?? []).map((file) => file.path);
    changes.push({
      item: name,
      kind,
      tier,
      type: "added",
      title: `新增 ${title}`,
      body: `新增${KIND_LABEL[kind] ?? kind}条目，安装命令：npx shadcn@latest add @uiora/${name}。`,
      action: "none",
      files,
    });
    continue;
  }

  if (before && !after) {
    const files = (fromManifestItems.get(name)?.files ?? []).map((file) => file.path);
    changes.push({
      item: name,
      kind,
      tier,
      type: "breaking",
      title: `移除 ${title}`,
      body: "该条目已从 registry 移除；升级后请删除引用，或固定使用旧版本 URL。",
      action: "breaking",
      files,
    });
    continue;
  }

  const files = fileChanges(fromManifestItems.get(name), toManifestItems.get(name));
  const signatureReasons = diffSignature(fromSignatures[name], toSignatures[name]);
  const dependencyChanged =
    JSON.stringify(before?.dependencies ?? []) !== JSON.stringify(after?.dependencies ?? []) ||
    JSON.stringify(before?.registryDependencies ?? []) !== JSON.stringify(after?.registryDependencies ?? []);

  if (signatureReasons.length > 0) {
    changes.push({
      item: name,
      kind,
      tier,
      type: "breaking",
      title: `${title} 的 Props 有不兼容变更`,
      body: `${signatureReasons.join("；")}。`,
      action: "breaking",
      files,
    });
    continue;
  }

  if (files.length > 0) {
    changes.push({
      item: name,
      kind,
      tier,
      type: "changed",
      title: `更新 ${title}`,
      body: `变更文件：${files.join("、")}。已有的安装需要重新拉取源码。`,
      action: "reinstall",
      files,
    });
    continue;
  }

  if (dependencyChanged) {
    changes.push({
      item: name,
      kind,
      tier,
      type: "deps",
      title: `${title} 的依赖发生变化`,
      body: "依赖声明有更新，建议重新安装以同步 package.json。",
      action: "reinstall",
      files,
    });
  }
}

const changedFiles = [...new Set(changes.flatMap((change) => change.files))].sort();

const draft = {
  version: toVersion,
  date: new Date().toISOString().slice(0, 10),
  summary: "（待补充：一句话概括本版本）",
  contentHash: manifestHash(toManifest),
  changedFiles,
  changes,
};

if (toStdout) {
  console.log(JSON.stringify(draft, null, 2));
} else {
  const out = path.join(RELEASES, `${toVersion}.draft.json`);
  await mkdir(RELEASES, { recursive: true });
  await writeFile(out, `${JSON.stringify(draft, null, 2)}\n`);
  console.log(`Changelog 草稿：${path.relative(ROOT, out)}（${changes.length} 条）`);
  console.log("请人工补充 summary 与 body 后，改名为 releases/<version>.json 并提交。");
}
