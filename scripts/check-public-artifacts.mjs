/**
 * 公开产物断言
 * ---------------------------------------------------------------------------
 * 发布前确认 public/r 只包含 free 条目，且 catalog 不含源码、manifest 哈希与
 * 磁盘文件一致。这条检查是 Pro 边界的最后一道闸门：任何一次误把付费内容打进
 * 公开目录，都会在这里失败而不是被用户发现。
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

for (const item of index.items ?? []) {
  if (item.tier !== "free") {
    problems.push(`索引中 ${item.name} 的 tier 为 ${item.tier}，公开产物只允许 free`);
  }
}

for (const item of catalog.items ?? []) {
  if ("files" in item) {
    problems.push(`catalog.json 中 ${item.name} 含 files 字段，可能泄露源码`);
  }
  if (item.tier !== "free") {
    problems.push(`catalog.json 中 ${item.name} 的 tier 为 ${item.tier}`);
  }
}

for (const entry of manifest.items ?? []) {
  const itemFile = path.join(OUT, `${entry.name}.json`);
  if (!(await exists(itemFile))) {
    problems.push(`manifest 引用了不存在的 ${entry.name}.json`);
    continue;
  }
  const payload = await readJson(itemFile);
  if (payload.tier !== "free") {
    problems.push(`${entry.name}.json 的 tier 为 ${payload.tier}`);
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
  `公开产物 OK：${index.items.length} 个 free item，manifest 哈希一致，catalog 无源码。`,
);
