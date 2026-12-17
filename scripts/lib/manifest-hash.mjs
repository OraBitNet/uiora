/**
 * Release manifest 内容哈希
 * ---------------------------------------------------------------------------
 * 只覆盖条目名与文件路径/哈希，与生成时间和绝对路径无关。发布时由
 * diff-release 写入 releases/<version>.json 固化；build-registry 只读取该值，
 * 不再用当前构建重算历史版本。
 */
import { createHash } from "node:crypto";

export function manifestHash(manifest) {
  const entries = (manifest.items ?? [])
    .map((item) => ({
      name: item.name,
      files: (item.files ?? [])
        .map(({ path: filePath, sha256 }) => ({ path: filePath, sha256 }))
        .sort((left, right) => left.path.localeCompare(right.path)),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  return createHash("sha256").update(JSON.stringify(entries)).digest("hex");
}
