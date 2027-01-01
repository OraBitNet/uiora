/** 注册表唯一入口。目录决定交付形态，文件名决定安装名。 */
import { readdir } from "node:fs/promises";
import { KIND_ORDER, RESERVED_NAMES, registryViews } from "./core.ts";
import type { RegistryItem, RegistryKind } from "./core.ts";
import { buildItem } from "./helpers.ts";

export * from "./core.ts";

const root = new URL("./items/", import.meta.url);
const directories = await readdir(root, { withFileTypes: true });
for (const entry of directories) {
  if (!entry.isDirectory() || !KIND_ORDER.some((kind) => kind === entry.name)) {
    throw new Error(`注册表目录中存在未知条目：items/${entry.name}`);
  }
}

async function loadKind(kind: RegistryKind): Promise<RegistryItem[]> {
  const dir = new URL(`${kind}/`, root);
  const names: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === ".gitkeep") continue;
    const name = entry.name.slice(0, -3);
    if (!entry.isFile() || !entry.name.endsWith(".ts") || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      throw new Error(`非法注册声明：items/${kind}/${entry.name}，应使用 <kebab-case>.ts`);
    }
    if (RESERVED_NAMES.has(name)) throw new Error(`${name} 是目录或分发文件保留名`);
    names.push(name);
  }
  // 先移除扩展名再排序，保证 button 排在 button-group 前。
  return Promise.all(
    names.sort().map(async (name) => {
      const { item } = await import(new URL(`${name}.ts`, dir).href);
      return buildItem(kind, name, item);
    }),
  );
}

export const registry = (await Promise.all(KIND_ORDER.map(loadKind))).flat();
export const { getRegistryItem, componentItems, libraryItems, kindCounts } =
  registryViews(registry);
