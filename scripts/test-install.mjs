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
import { registry } from "../registry/registry.ts";

const ROOT = process.cwd();
const problems = [];
const fail = (message) => problems.push(message);
const PEER_PACKAGES = new Set(["react", "react-dom", "next"]);
const RESOLVE_SUFFIXES = [
  "",
  ".ts",
  ".tsx",
  ".css",
  ".module.css",
  "/index.ts",
  "/index.tsx",
];

const tmp = await mkdtemp(path.join(os.tmpdir(), "uiora-install-"));

const isFile = async (file) => {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
};

function specifiersOf(source) {
  const found = new Set();
  for (const pattern of [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s+["']([^"']+)["']/g,
  ]) {
    for (const match of source.matchAll(pattern)) found.add(match[1]);
  }
  return [...found];
}

function packageNameOf(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

async function resolveRelative(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const suffix of RESOLVE_SUFFIXES) {
    if (await isFile(base + suffix)) return base + suffix;
  }
  return null;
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
          if (!(await resolveRelative(installed, specifier))) {
            fail(`${file.target}: 安装后无法解析 ${specifier}`);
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
    process.exit(1);
  }

  console.log(
    `Install OK: ${registry.length} 个 item，${copied} 个文件，import 全部可解析。`,
  );
} finally {
  await rm(tmp, { recursive: true, force: true });
}
