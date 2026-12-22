"use client";

import { ThemeSwitch, type Theme, type ThemeSwitchVariant } from "../theme-switch/theme-switch";

export interface ThemeSwitchSplitProps {
  /** Current appearance. The control is controlled: pass the live theme and handle changes in onThemeChange. */
  theme: Theme;
  /** Called with the next theme, the active variant and the trigger element, so the page can run its own view transition. */
  onThemeChange: (next: Theme, variant: ThemeSwitchVariant, trigger: HTMLElement) => void;
  /** Accessible name. Defaults to "Switch to <next> mode". */
  label?: string;
  /** Collapse to a square icon-only button. */
  iconOnly?: boolean;
}

/** The next appearance opens from a slim center seam. A preset of ThemeSwitch pinned to the split transition. */
export function ThemeSwitchSplit(props: ThemeSwitchSplitProps) {
  return <ThemeSwitch variant="split" {...props} />;
}

export default ThemeSwitchSplit;
