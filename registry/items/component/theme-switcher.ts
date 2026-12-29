import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Theme Switcher",
  description:
    "One light and dark toggle with four motion presets — reveal, eclipse, split and rise — chosen through the variant prop.",
  descriptionZh:
    "一个浅色/深色切换控件，通过 variant 属性选择 reveal、eclipse、split、rise 四种过渡。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/cx"],
  whenToUse:
    "A light and dark appearance toggle in a header or settings panel. It is controlled: the page owns the theme and can run its own view transition on change. Choose the transition with the variant prop.",
  whenToUseZh:
    "放在页头或设置面板里的浅色/深色外观切换。组件受控：主题由页面持有，可在切换时运行页面自己的视图过渡。过渡方式由 variant 属性选择。",
} satisfies ComponentDefinition;
