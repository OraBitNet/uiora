import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Color Picker",
  description:
    "Color swatch expands into a picker: saturation area, hue and alpha sliders, format switching, contrast readout, and saved colors.",
  descriptionZh:
    "色块展开成取色器：饱和区、色相与透明度滑道、格式切换、对比度读数与收藏色。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Scenarios that need precise colors, such as theme or tag colors. Use `chip-group` to choose among preset colors; still use it when alpha and format conversion are needed.",
  whenToUseZh:
    "主题色、标签色等需要精确取值的场景。只在一组预设色中选择时用 chip-group；需要 alpha 与格式转换时仍用它。",
} satisfies ComponentDefinition;
