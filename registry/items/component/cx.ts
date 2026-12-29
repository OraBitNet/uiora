import type { AssetDefinition } from "../../core.ts";

export const item = {
  title: "cx",
  description:
    "Tiny zero-dependency utility for composing conditional classNames.",
  descriptionZh:
    "拼接条件 className 的小工具，零依赖。",
  type: "registry:lib",
  files: [
    { path: "lib/cx.ts", type: "registry:lib" },
  ],
} satisfies AssetDefinition;
