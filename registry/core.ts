export type RegistryFileType = "registry:ui" | "registry:file" | "registry:lib";

export const KIND_ORDER = ["component", "block", "screen", "ai"] as const;
export type RegistryKind = (typeof KIND_ORDER)[number];
export type RegistryKindCounts = Record<RegistryKind, number>;

/** 成熟度：stable 必须有可自动验证的 a11y 与键盘测试，beta / experimental 按覆盖程度递降。 */
export type RegistryStatus = "stable" | "beta" | "experimental";

/** 随目录发布的条目接入契约。 */
export interface RegistryContract {
  schemaVersion: 1;
  callbacks: Array<{
    name: string;
    signature: string;
    required?: boolean;
    description: string;
  }>;
  state: {
    owner: "component" | "consumer" | "shared";
    description: string;
    controlledProps?: string[];
  };
  failure: {
    default: string;
    retry?: string;
    notes?: string;
  };
  data: {
    demoFiles: string[];
    mustReplace: boolean;
    notes?: string;
  };
}

/** 可依赖同层和更低层的条目。展示顺序由 KIND_ORDER 单独决定。 */
export const KIND_LEVEL: Record<RegistryKind, number> = {
  component: 0,
  ai: 1,
  block: 2,
  screen: 3,
};

/** 目录与 URL 的保留名，任何条目都不能占用。 */
export const RESERVED_NAMES = new Set([
  "registry",
  "registry-meta",
  "manifest",
  "signatures",
  "changelog",
  "catalog",
  "uiora-skill",
  "migrate-from-shadcn-skill",
  "screen",
  "lib",
  "ai",
  "blocks",
  "screens",
]);

export interface RegistryFile {
  /** Path inside this repository. */
  path: string;
  /** Path the file lands on in the user's project. */
  target: string;
  type: RegistryFileType;
}

export type PreviewStrategy = "inline" | "isolated" | "screen";

export interface PreviewConfig {
  strategy?: PreviewStrategy;
}

interface Metadata {
  title: string;
  description: string;
  descriptionZh: string;
  dependencies?: string[];
  registryDependencies?: string[];
  preview?: PreviewConfig;
  contract?: string;
  status?: RegistryStatus;
  whenToUse?: string;
  whenToUseZh?: string;
}

/** 声明中的文件名相对于条目目录，sharedFiles 相对于 uiora/lib。 */
export interface ViewDefinition extends Metadata {
  whenToUse: string;
  whenToUseZh: string;
  extraFiles?: string[];
  sharedFiles?: string[];
  sampleData?: string[];
}

export type ComponentDefinition = Omit<ViewDefinition, "sampleData">;
export type BlockDefinition = ViewDefinition;

export interface ScreenDefinition extends ViewDefinition {
  sampleData: string[];
}

/** 基础文件和工具库显式给出相对于 uiora/ 的源码路径。 */
export interface AssetDefinition extends Metadata {
  type: "registry:file" | "registry:lib";
  files: { path: string; type: "registry:file" | "registry:lib" }[];
}

export interface RegistryItem extends Metadata {
  name: string;
  kind: RegistryKind;
  type: RegistryFileType | "registry:block";
  status: RegistryStatus;
  files: RegistryFile[];
  sampleData?: string[];
}

export function kindOf(item: { kind?: RegistryKind }): RegistryKind {
  return item.kind ?? "component";
}

export function statusOf(item: { status?: RegistryStatus }): RegistryStatus {
  return item.status ?? "beta";
}

const SOURCE_PREFIX: Record<RegistryKind, string> = {
  component: "",
  block: "blocks/",
  screen: "screen/",
  ai: "ai/",
};

export function itemDirOf(item: { name: string; kind?: RegistryKind }): string {
  return `registry/uiora/${SOURCE_PREFIX[kindOf(item)]}${item.name}`;
}

/** 构建入口和独立发布的 TypeScript 快照共用同一组查询。 */
export function registryViews(items: RegistryItem[]) {
  const byName = new Map<string, RegistryItem>();
  for (const item of items) {
    if (byName.has(item.name)) throw new Error(`注册名称重复：${item.name}`);
    byName.set(item.name, item);
  }
  const libraryItems = items.filter((item) =>
    item.kind === "block" ? item.type === "registry:block" : item.type === "registry:ui",
  );
  const kindCounts = Object.fromEntries(
    KIND_ORDER.map((kind) => [
      kind,
      libraryItems.filter((item) => item.kind === kind).length,
    ]),
  ) as RegistryKindCounts;
  return {
    getRegistryItem: (name: string) => byName.get(name),
    libraryItems,
    componentItems: libraryItems.filter((item) => item.kind === "component"),
    kindCounts,
  };
}
