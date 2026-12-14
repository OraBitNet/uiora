/**
 * PasswordField 演示（预览专用，不进 registry files）。
 */
import { PasswordField } from "../../registry/uiora/password-field/password-field";

export function LoginPassword() {
  return (
    <div style={{ width: "100%", maxWidth: 320 }}>
      <PasswordField
        label="密码"
        name="password"
        autoComplete="current-password"
        description="至少 8 位，建议混合字母与数字。"
      />
    </div>
  );
}
