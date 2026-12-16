/**
 * OtpInput 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { useState } from "react";
import { OtpInput } from "../../registry/uiora/blocks/otp-input/otp-input";

export function Default() {
  const [code, setCode] = useState("482");
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 360 }}>
        <OtpInput label="Verification code" description="Use the six digit code from your email." value={code} onChange={setCode} autoFocus />
      </div>
    </div>
  );
}
