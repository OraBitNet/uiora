import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "File Upload",
  description:
    "A file selection and upload block with drag and drop, type and size validation, per-file progress, retry, removal, and keyboard access.",
  descriptionZh:
    "文件选择与上传区块：支持拖放、类型与大小校验、逐文件进度、失败重试、删除与键盘操作。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A document or media intake where people need to see constraints, upload progress, and recover from invalid files. Use `input` for a single short text value and `avatar` for a profile image crop.",
  whenToUseZh:
    "需要展示约束、上传进度并可从无效文件恢复的文档或媒体收集场景。单个短文本值用 input；头像裁切用 avatar。",
} satisfies BlockDefinition;
