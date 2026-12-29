/**
 * Registry 校验
 * ---------------------------------------------------------------------------
 * 确认 registry/registry.ts 声明的分发内容与仓库实际状态一致：
 *   - 每个 item 的 name / kind / type 合法，且不占用保留名 registry
 *   - 每个 files[].path 真实存在，target 与安装路径一一对应
 *   - registry 源码不使用 @/ 别名，相对 import 可以解析
 *   - 源码 import 的 npm 包都声明在 dependencies 里
 *   - 组件样式不写十六进制颜色、!important 或 color-mix(in oklch, ...)
 *
 * 站点侧的文档覆盖（Props、可访问性、示例）由 uiora-web 仓库的 check:content 负责，
 * 本脚本只校验分发内容自身。
 *
 * 运行：npm run check:registry（需要 Node 24+，使用原生 TypeScript 类型擦除）
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import {
  KIND_LEVEL,
  KIND_ORDER,
  componentItems,
  getRegistryItem,
  itemDirOf,
  kindOf,
  registry,
  statusOf,
} from "../registry/registry.ts";
import {
  PEER_PACKAGES,
  packageNameOf,
  resolveRelative,
  specifiersOf,
} from "./lib/registry-imports.mjs";

const ROOT = process.cwd();
const problems = [];
const fail = (message) => problems.push(message);

const abs = (file) => path.join(ROOT, file);
const read = (file) => readFile(abs(file), "utf8");
const exists = async (file) => {
  try {
    return (await stat(abs(file))).isFile();
  } catch {
    return false;
  }
};

const CJK = /[\u4e00-\u9fff]/;
const PACKAGE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const ITEM_TYPES = new Set([
  "registry:ui",
  "registry:block",
  "registry:file",
  "registry:lib",
]);
const FILE_TYPES = new Set(["registry:ui", "registry:file", "registry:lib"]);
const STATUSES = new Set(["stable", "beta", "experimental"]);
const CONTRACT_STATE_OWNERS = new Set(["component", "consumer", "shared"]);
const IMPORTANT_ALLOWLIST = new Set([
  "registry/uiora/button/button.module.css",
  "registry/uiora/expanding-button-group/expanding-button-group.module.css",
  "registry/uiora/dialog/dialog.module.css",
  "registry/uiora/drawer/drawer.module.css",
  "registry/uiora/bottom-sheet/bottom-sheet.module.css",
  "registry/uiora/streamgraph/streamgraph.module.css",
  "registry/uiora/waffle-chart/waffle-chart.module.css",
]);
const HEX_ALLOWLIST = new Set(["registry/uiora/foundation.css"]);

function validateContract(where, contract) {
  if (!contract || typeof contract !== "object" || Array.isArray(contract)) {
    fail(`${where}: 接入契约必须是 JSON 对象`);
    return;
  }
  if (contract.schemaVersion !== 1) {
    fail(`${where}: 接入契约 schemaVersion 必须是 1`);
  }
  if (!Array.isArray(contract.callbacks)) {
    fail(`${where}: 接入契约 callbacks 必须是数组`);
  } else {
    for (const callback of contract.callbacks) {
      if (!callback || typeof callback !== "object") {
        fail(`${where}: 接入契约 callbacks 含非法条目`);
        continue;
      }
      if (
        typeof callback.name !== "string" ||
        !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback.name)
      ) {
        fail(`${where}: 接入契约 callback.name 不合法（${callback.name}）`);
      }
      if (typeof callback.signature !== "string" || !callback.signature.trim()) {
        fail(`${where}: 接入契约 ${callback.name} 缺少 signature`);
      }
      if (typeof callback.description !== "string" || !callback.description.trim()) {
        fail(`${where}: 接入契约 ${callback.name} 缺少 description`);
      }
      if (callback.required !== undefined && typeof callback.required !== "boolean") {
        fail(`${where}: 接入契约 ${callback.name} 的 required 必须是布尔值`);
      }
    }
  }
  const state = contract.state;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    fail(`${where}: 接入契约缺少 state`);
  } else {
    if (!CONTRACT_STATE_OWNERS.has(state.owner)) {
      fail(`${where}: 接入契约 state.owner 必须是 component / consumer / shared`);
    }
    if (typeof state.description !== "string" || !state.description.trim()) {
      fail(`${where}: 接入契约缺少 state.description`);
    }
    if (
      state.controlledProps !== undefined &&
      (!Array.isArray(state.controlledProps) ||
        state.controlledProps.some((prop) => typeof prop !== "string" || !prop.trim()))
    ) {
      fail(`${where}: 接入契约 state.controlledProps 必须是非空字符串数组`);
    }
  }
  const failure = contract.failure;
  if (!failure || typeof failure !== "object" || Array.isArray(failure)) {
    fail(`${where}: 接入契约缺少 failure`);
  } else {
    if (typeof failure.default !== "string" || !failure.default.trim()) {
      fail(`${where}: 接入契约缺少 failure.default`);
    }
    for (const key of ["retry", "notes"]) {
      if (failure[key] !== undefined && typeof failure[key] !== "string") {
        fail(`${where}: 接入契约 failure.${key} 必须是字符串`);
      }
    }
  }
  const data = contract.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    fail(`${where}: 接入契约缺少 data`);
  } else {
    if (
      !Array.isArray(data.demoFiles) ||
      data.demoFiles.some((file) => typeof file !== "string" || !file.trim())
    ) {
      fail(`${where}: 接入契约 data.demoFiles 必须是字符串数组`);
    }
    if (typeof data.mustReplace !== "boolean") {
      fail(`${where}: 接入契约 data.mustReplace 必须是布尔值`);
    }
    if (data.notes !== undefined && typeof data.notes !== "string") {
      fail(`${where}: 接入契约 data.notes 必须是字符串`);
    }
  }
}

const sourceFiles = new Set();
const targets = new Map();
for (const item of registry) {
  const where = item.name;
  const kind = kindOf(item);
  if (!KIND_ORDER.includes(item.kind)) fail(`${where}: kind 非法`);
  if ("category" in item) fail(`${where}: 请移除 category 字段`);
  if (item.status !== undefined && !STATUSES.has(item.status)) {
    fail(`${where}: status 非法（应为 stable / beta / experimental）`);
  }
  if (statusOf(item) === "stable") {
    if (!item.whenToUse?.trim()) {
      fail(`${where}: stable 条目必须提供 whenToUse，写清何时不要使用`);
    }
    const testFile = `tests/${item.name}.test.tsx`;
    if (!(await exists(testFile))) {
      fail(`${where}: stable 条目缺少 tests/${item.name}.test.tsx`);
    } else {
      const testSource = await read(testFile);
      if (!/\baxe\s*\(/.test(testSource)) {
        fail(`${where}: stable 条目的测试必须包含 axe(...) 无障碍断言`);
      }
      if (!/(?:\buser\.(?:keyboard|type|tab)\s*\(|\buserEvent\.(?:keyboard|type|tab)\s*\()/.test(testSource)) {
        fail(`${where}: stable 条目的测试必须包含 userEvent 键盘交互用例`);
      }
    }
  }
  if (kind === "block" && item.type !== "registry:block") {
    fail(`${where}: block 的 type 必须是 registry:block`);
  }
  if (kind !== "block" && item.type === "registry:block") {
    fail(`${where}: 只有 kind:block 可以使用 registry:block`);
  }
  if ((kind === "block" || kind === "screen") && (item.registryDependencies ?? []).length < 2) {
    fail(`${where}: ${kind} 至少需要 2 个 registryDependencies（组合自既有条目）`);
  }
  if ((kind === "block" || kind === "screen") && !(item.sampleData ?? []).length) {
    fail(`${where}: ${kind} 必须提供 sampleData，否则安装后是空白`);
  }
  if (item.contract && !(await exists(item.contract))) {
    fail(`${where}: 缺少接入契约文件 ${item.contract}`);
  } else if (item.contract) {
    try {
      validateContract(where, JSON.parse(await read(item.contract)));
    } catch {
      fail(`${where}: 接入契约不是合法 JSON（${item.contract}）`);
    }
  }

  if (!item.title?.trim()) fail(`${where}: 缺少 title`);
  if (!item.description?.trim()) fail(`${where}: 缺少 description`);
  if (!ITEM_TYPES.has(item.type)) fail(`${where}: type 非法`);
  if (["registry:ui", "registry:block"].includes(item.type) && !item.whenToUse?.trim()) {
    fail(`${where}: ${item.type} 必须提供 whenToUse`);
  }

  // 产物默认字段是英文，中文副本只给文档站用；两者都不能缺，也不能放反。
  if (!item.descriptionZh?.trim()) {
    fail(`${where}: 缺少 descriptionZh（站点的中文描述）`);
  }
  if (CJK.test(item.description) || CJK.test(item.descriptionZh) === false) {
    fail(`${where}: description 必须是英文，中文写进 descriptionZh`);
  }
  if (item.whenToUse && !item.whenToUseZh?.trim()) {
    fail(`${where}: 提供了 whenToUse 就必须同时提供 whenToUseZh`);
  }
  if (item.whenToUseZh && (!CJK.test(item.whenToUseZh) || CJK.test(item.whenToUse))) {
    fail(`${where}: whenToUse 必须是英文，中文写进 whenToUseZh`);
  }

  for (const dependency of item.dependencies ?? []) {
    if (!PACKAGE.test(dependency)) {
      fail(`${where}: dependencies 中的 ${JSON.stringify(dependency)} 不是合法包名`);
    }
  }

  for (const dependency of item.registryDependencies ?? []) {
    const match = /^@uiora\/([a-z0-9-]+)$/.exec(dependency);
    if (!match) {
      fail(`${where}: registryDependencies 必须使用 @uiora/<name> 形式`);
      continue;
    }
    if (!getRegistryItem(match[1])) {
      fail(`${where}: registryDependencies 引用了不存在的 ${dependency}`);
    }
  }

  if (!item.files?.length) {
    fail(`${where}: files 不能为空`);
    continue;
  }

  const paths = new Set();
  for (const file of item.files) {
    if (paths.has(file.path)) fail(`${where}: 文件重复 ${file.path}`);
    paths.add(file.path);
    sourceFiles.add(file.path);
    const key = file.target.toLowerCase();
    const previous = targets.get(key);
    // 多个条目可以内联同一份共享 Hook，安装内容必须完全一致。
    if (
      previous &&
      (previous.path !== file.path ||
        previous.type !== file.type ||
        !file.path.startsWith("registry/uiora/lib/"))
    ) {
      fail(`${where}: ${file.target} 与 ${previous.path} 的安装路径冲突`);
    }
    targets.set(key, file);
    if (!FILE_TYPES.has(file.type)) {
      fail(`${where}: ${file.path} 的 type 非法`);
    }
    if (!(await exists(file.path))) {
      fail(`${where}: 缺少源文件 ${file.path}`);
      continue;
    }

    const expectedTarget = file.path.replace(/^registry\//, "components/");
    if (file.target !== expectedTarget) {
      fail(`${where}: ${file.path} 的 target 应为 ${expectedTarget}`);
    }
    if (!file.target.startsWith("components/uiora/")) {
      fail(`${where}: ${file.target} 必须落在 components/uiora/ 下`);
    }

    const source = await read(file.path);

    if (/\.(?:ts|tsx)$/.test(file.path)) {
      for (const specifier of specifiersOf(source)) {
        if (specifier.startsWith("@/")) {
          fail(`${where}: ${file.path} 使用了 @/ 别名（${specifier}），安装后会失效`);
          continue;
        }
        if (specifier.startsWith(".")) {
          if (!(await resolveRelative(file.path, specifier, exists))) {
            fail(`${where}: ${file.path} 无法解析相对 import ${specifier}`);
          }
          continue;
        }
        if (specifier.startsWith("node:")) continue;

        const packageName = packageNameOf(specifier);
        if (PEER_PACKAGES.has(packageName)) continue;
        if (!(item.dependencies ?? []).includes(packageName)) {
          fail(`${where}: ${file.path} 导入了 ${packageName}，但没有写进 dependencies`);
        }
      }
    }

    if (file.path.endsWith(".css")) {
      if (/#[0-9a-f]{3,8}\b/i.test(source) && !HEX_ALLOWLIST.has(file.path)) {
        fail(`${where}: ${file.path} 出现十六进制颜色，请改用 token`);
      }
      if (/!important/.test(source) && !IMPORTANT_ALLOWLIST.has(file.path)) {
        fail(`${where}: ${file.path} 使用了 !important`);
      }
      if (/color-mix\(\s*in\s+oklch\b/.test(source)) {
        fail(`${where}: ${file.path} 使用 color-mix(in oklch)，请改为 in oklab`);
      }
    }
  }

  if (item.type === "registry:ui" || item.type === "registry:block") {
    const dir = itemDirOf(item);
    for (const file of [`${item.name}.tsx`, `${item.name}.module.css`]) {
      if (!paths.has(`${dir}/${file}`)) fail(`${where}: files 缺少 ${dir}/${file}`);
    }
    for (const sample of item.sampleData ?? []) {
      if (!paths.has(sample)) fail(`${where}: 示例数据未随条目安装 ${sample}`);
    }
  }
}

// 反向比对能发现整个条目漏注册、额外文件漏声明以及路径大小写错误。
const diskFiles = new Set();
for (const entry of await readdir("registry/uiora", { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || entry.name.startsWith(".")) continue;
  const file = path.join(entry.parentPath, entry.name).split(path.sep).join("/");
  diskFiles.add(file);
  if (!sourceFiles.has(file)) fail(`未注册的源码文件：${file}`);
}
for (const file of sourceFiles) {
  if (!diskFiles.has(file)) fail(`请核对源码路径和大小写：${file}`);
}

// 依赖只能向下：低层级可以引用同层级或更低层级，不能引用更高层级。
for (const item of registry) {
  const fromKind = kindOf(item);
  const fromLevel = KIND_LEVEL[fromKind];
  if (!Number.isInteger(fromLevel)) continue;
  for (const dependency of item.registryDependencies ?? []) {
    const target = getRegistryItem(dependency.replace(/^@uiora\//, ""));
    if (!target) continue;
    const toKind = kindOf(target);
    const toLevel = KIND_LEVEL[toKind];
    if (Number.isInteger(toLevel) && toLevel > fromLevel) {
      fail(
        `${item.name}: 依赖层级越界，${fromKind} 不能依赖 ${toKind}（${dependency}）`,
      );
    }
  }
}

// 环检测：DFS 三色标记，失败时输出完整环路。
const visitState = new Map();
const stack = [];
const reportedCycles = new Set();

function walkDependencies(name) {
  const state = visitState.get(name) ?? 0;
  if (state === 2) return;
  if (state === 1) {
    const start = stack.indexOf(name);
    const cycle = [...stack.slice(start), name];
    const key = [...cycle].sort().join("→");
    if (!reportedCycles.has(key)) {
      reportedCycles.add(key);
      fail(`检测到循环依赖：${cycle.join(" → ")}`);
    }
    return;
  }
  visitState.set(name, 1);
  stack.push(name);
  const item = getRegistryItem(name);
  for (const dependency of item?.registryDependencies ?? []) {
    const target = dependency.replace(/^@uiora\//, "");
    if (getRegistryItem(target)) walkDependencies(target);
  }
  stack.pop();
  visitState.set(name, 2);
}

for (const item of registry) walkDependencies(item.name);

if (problems.length > 0) {
  console.error(
    `Registry 校验失败：\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
  );
  process.exit(1);
}

console.log(
  `Registry OK: ${registry.length} 个 item，${componentItems.length} 个组件，${sourceFiles.size} 个独立文件。`,
);
