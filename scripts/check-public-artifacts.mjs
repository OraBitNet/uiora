/**
 * 公开产物断言
 * ---------------------------------------------------------------------------
 * 发布前确认 catalog 不含源码、manifest 哈希与磁盘文件一致、契约数据完整。
 *
 * 运行：npm run check:artifacts（需先执行 registry:build）
 */
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "r");
const problems = [];

async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

if (!(await exists(path.join(OUT, "registry.json")))) {
  console.error("public/r 尚未生成，请先运行 npm run registry:build。");
  process.exit(1);
}

const index = await readJson(path.join(OUT, "registry.json"));
const catalog = await readJson(path.join(OUT, "catalog.json"));
const manifest = await readJson(path.join(OUT, "manifest.json"));

for (const item of catalog.items ?? []) {
  if ("files" in item) {
    problems.push(`catalog.json 中 ${item.name} 含 files 字段，可能泄露源码`);
  }
  if ("tier" in item) {
    problems.push(`catalog.json 中 ${item.name} 仍含已废弃的 tier 字段`);
  }
}

for (const entry of manifest.items ?? []) {
  const itemFile = path.join(OUT, `${entry.name}.json`);
  if (!(await exists(itemFile))) {
    problems.push(`manifest 引用了不存在的 ${entry.name}.json`);
    continue;
  }
  const payload = await readJson(itemFile);
  if ("tier" in payload) {
    problems.push(`${entry.name}.json 仍含已废弃的 tier 字段`);
  }
  for (const file of payload.files ?? []) {
    const expected = entry.files.find((candidate) => candidate.path === file.path);
    if (!expected) {
      problems.push(`${entry.name}.json 的 ${file.path} 不在 manifest 中`);
      continue;
    }
    const digest = createHash("sha256").update(file.content ?? "").digest("hex");
    if (digest !== expected.sha256) {
      problems.push(`${entry.name} 的 ${file.path} 哈希与 manifest 不一致`);
    }
  }
}

if (problems.length > 0) {
  console.error(
    `公开产物校验失败：\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
  );
  process.exit(1);
}

console.log(
  `公开产物 OK：${index.items.length} 个 item，manifest 哈希一致，catalog 无源码。`,
);
