/**
 * UserMenu 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { CreditCard, Settings, UserRound } from "lucide-react";
import { UserMenu } from "../../registry/uiora/user-menu/user-menu";

const accountItems = [
  {
    label: "个人资料",
    icon: <UserRound size={16} strokeWidth={1.75} />,
    onSelect: () => {},
  },
  {
    label: "设置",
    icon: <Settings size={16} strokeWidth={1.75} />,
    keys: ["⌘", ","],
    onSelect: () => {},
  },
  {
    label: "账单",
    icon: <CreditCard size={16} strokeWidth={1.75} />,
    onSelect: () => {},
  },
];

export function Account() {
  const [theme, setTheme] = React.useState<"light" | "dark" | "system">("system");

  return (
    <UserMenu
      user={{ name: "林清", email: "linqing@orabit.net", plan: "Team" }}
      showName
      theme={theme}
      onThemeChange={setTheme}
      items={accountItems}
      onSignOut={async () => {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }}
    />
  );
}
