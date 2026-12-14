/**
 * PasswordStrength 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { PasswordStrength } from "../../registry/uiora/password-strength/password-strength";

export function NewPassword() {
  const [, setLevel] = React.useState(0);

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <PasswordStrength
        label="新密码"
        name="new-password"
        autoComplete="new-password"
        onValueChange={(_, strength) => setLevel(strength.level)}
      />
    </div>
  );
}
