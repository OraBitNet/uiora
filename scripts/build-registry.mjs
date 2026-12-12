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
// 只列名称与相对链接，描述留在 registry.json，控制在数百个组件也能一次读完。
// 全文使用英文：这个文件给 AI 与浏览器直接读取，避免中文在非 UTF-8 环境下乱码。
// 中文分类 → 英文标题。registry.ts 只存中文 category，英文标题无法从数据推导，
// 只能在这里维护；但分组的内容与顺序改为从 registry 实际存在的分类推导，新增分类
// 会自动出现。任何分类出现在 registry 却缺少英文标签时直接报错——不再静默漏掉。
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
// 按 CATEGORY_LABELS 声明顺序输出，只保留 registry 中真实存在的分类。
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
  "- Full index (descriptions, dependencies, files): https://registry.orabit.net/r/registry.json",
  "- Documentation: https://ui.orabit.net",
  "",
];
for (const category of orderedCategories) {
  const items = registry.filter((item) => item.category === category);
  llms.push(`## ${CATEGORY_LABELS[category]}`, "");
  for (const item of items) {
    llms.push(`- [${item.title}](/r/${item.name}.json)`);
  }
  llms.push("");
}
await writeFile(path.join(PUBLIC, "llms.txt"), llms.join("\n"));

console.log(`Registry built: ${registry.length} items → public/r`);
