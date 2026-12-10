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
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "r");
const REGISTRY_ROOT = path.join(ROOT, "registry");

if (process.argv.includes("--clean")) {
  await rm(OUT, { recursive: true, force: true });
  await rm(path.join(PUBLIC, "llms.txt"), { force: true });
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

// uiora-web 不再检出本仓库，只从线上产物构建。registry.ts（类型、category、
// whenToUse）不是 shadcn item，单独随产物发布，供站点还原成 TS 源码。
await writeFile(
  path.join(OUT, "registry-meta.json"),
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      itemNames: registry.map((item) => item.name),
      registrySource: await readFile(path.join(REGISTRY_ROOT, "registry.ts"), "utf8"),
    },
    null,
    2,
  )}\n`,
);

// 分发域名把 public 映射到站点根，所以 llms.txt 放在 public 根：
// registry.orabit.net/llms.txt；组件条目仍在 /r/*.json。
await writeFile(
  path.join(PUBLIC, "llms.txt"),
  [
    "# uiora registry",
    "",
    "> uiora 是以 shadcn registry 分发的 React 组件库。每个组件地址返回完整的 registry item JSON，",
    "> 可直接用 `npx shadcn@latest add <url>` 安装。",
    "",
    "- 索引: https://registry.orabit.net/r/registry.json",
    "- 文档: https://ui.orabit.net",
    "",
    "## Components",
    "",
    ...registry.map(
      (item) =>
        `- [${item.title}](https://registry.orabit.net/r/${item.name}.json): ${item.description}`,
    ),
    "",
  ].join("\n"),
);

console.log(`Registry built: ${registry.length} items → public/r`);
