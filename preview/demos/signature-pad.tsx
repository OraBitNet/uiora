/**
 * SignaturePad 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SignaturePad } from "../../registry/uiora/signature-pad/signature-pad";
import type { InkStroke } from "../../registry/uiora/signature-pad/signature-pad";

export function ContractSignature() {
  const [, setStrokes] = React.useState<InkStroke[]>([]);
  return (
    <div className="s-sign-demo">
      <SignaturePad
        signer="林知远"
        fileName="lin-signature"
        label="签署姓名"
        onChange={setStrokes}
      />
    </div>
  );
}
