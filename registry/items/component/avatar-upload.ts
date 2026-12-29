import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Avatar Upload",
  description:
    "Click or drop a photo to zoom it in place into a circular crop surface, then drag and zoom to upload through a progress ring with retry on failure.",
  descriptionZh:
    "点击或拖入照片后原地放大成圆形裁剪台，拖动与缩放后经进度环上传，失败可重试。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Profile photos, team avatars, or organization logos that need only one square image. Use `file-dropzone` for multi-file or document uploads; use `avatar` to only display an avatar; use a dedicated cropping tool for free aspect ratios.",
  whenToUseZh:
    "个人资料、团队头像、组织标识这类只需要一张方形图片的场景。多文件或文档上传用 file-dropzone；只展示头像用 avatar；需要自由裁切比例用专用裁剪工具。",
} satisfies ComponentDefinition;
