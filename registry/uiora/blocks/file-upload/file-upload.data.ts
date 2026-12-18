/** 示例数据：安装后可直接把这段配置传给 FileUpload。 */
export const fileUploadSample = {
  label: "Upload brief",
  description: "PDF or markdown, up to 10 MB.",
  accept: ".pdf,.md",
  maxSize: 10 * 1024 * 1024,
} as const;
