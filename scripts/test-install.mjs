/**
 * 安装冒烟测试
 * ---------------------------------------------------------------------------
 * 按 registry 声明的 target 把文件复制到临时目录，验证安装后的目录结构、
 * 相对 import 与 npm 依赖声明是否自洽，不依赖网络或 shadcn CLI。
 *
 *   npm run check:install
 */
import { cp, mkdir, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getRegistryItem, registry } from "../registry/registry.ts";
import {
  PEER_PACKAGES,
  packageNameOf,
  resolveRelative,
  specifiersOf,
} from "./lib/registry-imports.mjs";

const ROOT = process.cwd();
const problems = [];
const fail = (message) => problems.push(message);

const tmp = await mkdtemp(path.join(os.tmpdir(), "uiora-install-"));

const isFile = async (file) => {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
};

// 共享物理副本，但每个条目只能在自己及递归依赖的安装文件中解析导入。
function installTargets(root) {
  const visited = new Set();
  const targets = new Set();
  function visit(item) {
    if (visited.has(item.name)) return;
    visited.add(item.name);
    for (const file of item.files) targets.add(file.target);
    for (const dependency of item.registryDependencies ?? []) {
      const child = getRegistryItem(dependency.replace(/^@uiora\//, ""));
      if (child) visit(child);
      else fail(`${item.name}: 缺少依赖 ${dependency}`);
    }
  }
  visit(root);
  return targets;
}

try {
  let copied = 0;

  for (const item of registry) {
    for (const file of item.files) {
      const source = path.join(ROOT, file.path);
      const target = path.join(tmp, file.target);
      await mkdir(path.dirname(target), { recursive: true });
      await cp(source, target);
      copied += 1;
    }
  }

  for (const item of registry) {
    const allowed = installTargets(item);
    const installedFile = (file) => allowed.has(file) && isFile(path.join(tmp, file));
    for (const file of item.files) {
      if (!/\.(?:ts|tsx)$/.test(file.path)) continue;

      const installed = path.join(tmp, file.target);
      const source = await readFile(installed, "utf8");

      for (const specifier of specifiersOf(source)) {
        if (specifier.startsWith("@/")) {
          fail(`${file.target}: 安装后仍使用 @/ 别名 ${specifier}`);
          continue;
        }
        if (specifier.startsWith(".")) {
          if (!(await resolveRelative(file.target, specifier, installedFile))) {
            fail(`${item.name}: 独立安装后 ${file.target} 无法解析 ${specifier}，请核对文件和 registryDependencies`);
          }
          continue;
        }
        if (specifier.startsWith("node:")) continue;

        const packageName = packageNameOf(specifier);
        if (PEER_PACKAGES.has(packageName)) continue;
        if (!(item.dependencies ?? []).includes(packageName)) {
          fail(
            `${file.target}: 导入了 ${packageName}，但 ${item.name} 没有声明依赖`,
          );
        }
      }
    }
  }

  if (problems.length > 0) {
    console.error(
      `安装冒烟失败：\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
    );
    process.exitCode = 1;
  } else {
    console.log(`Install OK: ${registry.length} 个条目独立安装，${copied} 条文件声明，import 全部可解析。`);
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
