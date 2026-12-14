/**
 * AvatarUpload 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { AvatarUpload } from "../../registry/uiora/avatar-upload/avatar-upload";

const simulateProgress = (report: (value: number) => void, duration = 1200) =>
  new Promise<void>((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const value = Math.min(1, (now - start) / duration);
      report(value);
      if (value < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });

export function ProfilePhoto() {
  return (
    <div className="s-avatar-demo">
      <div className="s-avatar-demo-head">
        <h3 className="s-avatar-demo-title">个人资料</h3>
        <p className="s-avatar-demo-lede">点击头像选择照片，拖动与滚轮调整裁剪。上传为模拟过程。</p>
      </div>
      <AvatarUpload
        name="林知远"
        onUpload={async (_image, { report }) => {
          await simulateProgress(report);
        }}
        onRemove={() => undefined}
      />
    </div>
  );
}
