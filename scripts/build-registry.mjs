/**
 * 生成静态 registry JSON
 * ---------------------------------------------------------------------------
 * 开发环境由 app/r/[name]/route.ts 动态响应；生产构建前把同一份数据写入
 * public/r，让静态托管和 `npx shadcn add <url>` 也能拿到完整内容。
 *
 *   npm run registry:build   # 生成 public/r/*.json
 *   npm run registry:clean   # 删除 public/r，开发时交还给动态路由
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { registry } from "../registry/registry.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "r");
const REGISTRY_ROOT = path.join(ROOT, "registry");

if (process.argv.includes("--clean")) {
  await rm(OUT, { recursive: true, force: true });
  console.log("Registry clean: public/r 已删除，开发环境使用动态路由。");
  process.exit(0);
}

async function inlineFiles(item) {
  return Promise.all(
    item.files.map(async (file) => ({
      path: file.path,
      target: file.target,
      type: file.type,
      content: await readFile(
        path.join(REGISTRY_ROOT, file.path.replace(/^registry[\\/]/, "")),
        "utf8",
      ),
    })),
  );
}

const index = {
  name: "uiora",
  homepage: "https://ui.orabit.net",
  items: registry.map((item) => ({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    registryDependencies: item.registryDependencies,
    files: item.files.map(({ path: filePath, target, type }) => ({
      path: filePath,
      target,
      type,
    })),
  })),
};

await mkdir(OUT, { recursive: true });
await writeFile(
  path.join(OUT, "registry.json"),
  `${JSON.stringify(index, null, 2)}\n`,
);

for (const item of registry) {
  const payload = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies ?? [],
    registryDependencies: item.registryDependencies ?? [],
    files: await inlineFiles(item),
  };
  await writeFile(
    path.join(OUT, `${item.name}.json`),
    `${JSON.stringify(payload, null, 2)}\n`,
  );
}

console.log(`Registry built: ${registry.length} items → public/r`);
