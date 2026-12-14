/**
 * FileDropzone 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { FileDropzone } from "../../registry/uiora/file-dropzone/file-dropzone";
import type { FileDropzoneItem, FileDropzoneUploadOptions } from "../../registry/uiora/file-dropzone/file-dropzone";

function simulateFileUpload(
  item: FileDropzoneItem,
  { onProgress, signal }: FileDropzoneUploadOptions,
) {
  return new Promise<void>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 12);
      onProgress(percent);
      if (percent < 100) return;
      clearInterval(timer);
      if (item.name.toLowerCase().includes("draft")) {
        reject(new Error("草稿文件未通过校验"));
      } else {
        resolve();
      }
    }, 180);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(new Error("已取消"));
    });
  });
}

const uploadHistoryItems: FileDropzoneItem[] = [
  { id: "q3", name: "q3-report.pdf", size: 842_000, status: "uploaded", progress: 100 },
  {
    id: "brand",
    name: "brand-kit.zip",
    size: 5_400_000,
    status: "failed",
    error: "网络中断，请重试",
    retryable: true,
  },
];

export function AttachmentUpload() {
  return (
    <div className="s-drop-demo">
      <FileDropzone
        accept=".pdf,image/*"
        maxFiles={3}
        maxSize={10 * 1024 * 1024}
        label="添加附件"
        description="拖入合同或截图，也可以从设备中选择"
        defaultItems={uploadHistoryItems}
        onUpload={simulateFileUpload}
      />
    </div>
  );
}
