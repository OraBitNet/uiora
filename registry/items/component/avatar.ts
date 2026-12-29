import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Avatar",
  description:
    "Avatar: hidden until the photo finishes downloading and fades in when ready, falls back to initials on failure or when no image is provided, and can mark online or offline status in the bottom-right corner.",
  descriptionZh:
    "头像：照片下载完成前保持隐藏并在就绪后淡入，失败或未提供图片时回退为首字母，右下角可标在线或离线状态。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Showing the identity of one person or entity, with emphasis on the face rather than the name. Use `avatar-group` or `presence-stack` to show several people at once; use `avatar-upload` when actions such as loading or deleting are layered on the avatar; use `badge` for a text-only identity.",
  whenToUseZh:
    "展示单个人或实体的身份，重点在脸而不是名字。一次展示多人时用 avatar-group 或 presence-stack；头像上叠加载入、删除等操作时用 avatar-upload；纯文字身份直接用徽标。",
} satisfies ComponentDefinition;
