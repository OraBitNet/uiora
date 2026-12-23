"use client";

import { FileUpload } from "../../registry/uiora/blocks/file-upload/file-upload";

function simulateUpload(
  file: File,
  { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal },
) {
  return new Promise<void>((resolve, reject) => {
    let percent = 0;
    let timer = 0;
    const finish = () => {
      window.clearInterval(timer);
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      finish();
      reject(new Error("Upload cancelled"));
    };
    timer = window.setInterval(() => {
      percent = Math.min(100, percent + 8);
      onProgress(percent);
      if (percent < 100) return;
      finish();
      if (file.name.toLowerCase().includes("draft")) {
        reject(new Error("Upload failed"));
      } else {
        resolve();
      }
    }, 140);
    signal.addEventListener("abort", abort, { once: true });
  });
}

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        padding: "var(--preview-padding, 24px)",
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "100%", maxWidth: 520 }}>
        <FileUpload
          label="Upload brief"
          description="PDF or markdown, up to 10 MB."
          accept=".pdf,.md"
          maxSize={10 * 1024 * 1024}
          onUpload={simulateUpload}
        />
      </div>
    </div>
  );
}
