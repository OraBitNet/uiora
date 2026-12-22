import * as React from "react";
import { ThemeSwitcher } from "../../registry/uiora/theme-switcher/theme-switcher";
import type { Theme } from "../../registry/uiora/theme-switcher/theme-switcher";

function useThemeToggle() {
  const [theme, setTheme] = React.useState<Theme>("light");
  React.useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "dark" || current === "light") setTheme(current);
  }, []);
  const onChange = (next: Theme) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };
  return { theme, onChange };
}

export function Reveal() {
  const { theme, onChange } = useThemeToggle();
  return <ThemeSwitcher theme={theme} variant="reveal" onThemeChange={onChange} />;
}

export function Eclipse() {
  const { theme, onChange } = useThemeToggle();
  return <ThemeSwitcher theme={theme} variant="eclipse" onThemeChange={onChange} />;
}

export function Split() {
  const { theme, onChange } = useThemeToggle();
  return <ThemeSwitcher theme={theme} variant="split" onThemeChange={onChange} />;
}

export function Rise() {
  const { theme, onChange } = useThemeToggle();
  return <ThemeSwitcher theme={theme} variant="rise" onThemeChange={onChange} />;
}

export function IconOnly() {
  const { theme, onChange } = useThemeToggle();
  return <ThemeSwitcher theme={theme} variant="reveal" iconOnly label="Toggle appearance" onThemeChange={onChange} />;
}
