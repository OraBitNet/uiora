import { itemDirOf, statusOf } from "./core.ts";
import type {
  AssetDefinition,
  RegistryFile,
  RegistryFileType,
  RegistryItem,
  RegistryKind,
  ViewDefinition,
} from "./core.ts";

function file(dir: string, relative: string, type: RegistryFileType): RegistryFile {
  const invalid = relative.split("/").some((part) => !part || part === "." || part === "..");
  if (invalid || relative.includes("\\") || relative.includes(":")) {
    throw new Error(`${dir} 中的文件路径无效：${relative}`);
  }
  const path = `${dir}/${relative}`;
  return { path, target: path.replace(/^registry\//, "components/"), type };
}

export function buildItem(
  kind: RegistryKind,
  name: string,
  definition: ViewDefinition | AssetDefinition,
): RegistryItem {
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
    throw new Error(`${kind}/${name}.ts 必须导出 item 对象`);
  }
  for (const key of ["category", "tier", "name", "kind", "target"]) {
    if (key in definition) throw new Error(`${kind}/${name}.ts 不接受字段 ${key}`);
  }
  const status = statusOf(definition);
  if ("type" in definition) {
    if (kind !== "component" || !["registry:file", "registry:lib"].includes(definition.type)) {
      throw new Error(`${name} 只有基础文件与工具库可以显式指定 type`);
    }
    const files = definition.files.map((entry) => file("registry/uiora", entry.path, entry.type));
    return { ...definition, name, kind, status, files };
  }

  const { extraFiles = [], sharedFiles = [], sampleData, ...metadata } = definition;
  if ("files" in metadata) throw new Error(`${name} 请使用 extraFiles 或 sharedFiles 声明额外文件`);
  if (sampleData && kind !== "block" && kind !== "screen") {
    throw new Error(`${name} 只有区块和屏幕可以声明 sampleData`);
  }
  const dir = itemDirOf({ name, kind });
  const samples = sampleData ?? (kind === "block" ? [`${name}.data.ts`] : []);
  const sampleFiles = samples.map((path) => file(dir, path, "registry:file"));
  // 区块把示例数据放在标准文件之后，屏幕沿用原有的末尾数据文件顺序。
  const files = [
    file(dir, `${name}.tsx`, "registry:ui"),
    file(dir, `${name}.module.css`, "registry:file"),
    ...(kind === "block" ? sampleFiles : []),
    ...extraFiles.map((path) => file(dir, path, "registry:file")),
    ...(kind === "screen" ? sampleFiles : []),
    ...sharedFiles.map((path) => file("registry/uiora/lib", path, "registry:lib")),
  ];
  return {
    ...metadata,
    name,
    kind,
    status,
    type: kind === "block" ? "registry:block" : "registry:ui",
    files,
    ...(sampleFiles.length ? { sampleData: sampleFiles.map((entry) => entry.path) } : {}),
  };
}
