import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Emoji Picker",
  description:
    "Full emoji picker with instant search, categories synced to scroll, skin tones, recent use, and a virtualized grid.",
  descriptionZh:
    "完整表情选择器：即时搜索、随滚动同步的分类、肤色、最近使用与虚拟化网格。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  extraFiles: ["emoji-data.ts"],
  whenToUse:
    "Message inputs, comment boxes, statuses, or page icons that need a full emoji set and search. Use `reactions` for a few fixed reactions; use `select` for a short fixed list.",
  whenToUseZh:
    "消息输入框、评论框、状态或页面图标等需要完整表情集与搜索的场景。少量固定回应用 reactions；短固定列表用 select。",
} satisfies ComponentDefinition;
