import * as React from "react";
import { ThemeSwitchRise } from "../../registry/uiora/theme-switch-rise/theme-switch-rise";
import type { Theme } from "../../registry/uiora/theme-switch/theme-switch";

export function Rise() {
  const [theme, setTheme] = React.useState<Theme>("light");
  React.useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "dark" || current === "light") setTheme(current);
  }, []);
  const onChange = (next: Theme) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };
  return <ThemeSwitchRise theme={theme} onThemeChange={onChange} />;
}
