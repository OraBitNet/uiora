import * as React from "react";
import { ThemeSwitchSplit } from "../../registry/uiora/theme-switch-split/theme-switch-split";
import type { Theme } from "../../registry/uiora/theme-switch/theme-switch";

export function Split() {
  const [theme, setTheme] = React.useState<Theme>("light");
  React.useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "dark" || current === "light") setTheme(current);
  }, []);
  const onChange = (next: Theme) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };
  return <ThemeSwitchSplit theme={theme} onThemeChange={onChange} />;
}
