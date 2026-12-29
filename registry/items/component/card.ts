import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Card",
  description:
    "Card: the image eases in slowly and status words roll letter by letter; a layer floats over the collapsed details, and the card itself morphs into a reading panel when expanded.",
  descriptionZh:
    "卡片：图片缓慢推近，状态词逐字滚动；在收起的详情上浮起一层，展开时卡片本身变形为阅读面板。",
  dependencies: ["motion", "@radix-ui/react-dialog", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A set of side-by-side content thumbnails that open to reveal full details, such as articles, projects, or album items. Do not wrap content that is itself the page body into a card; use `metric-card` when only one metric readout is needed; use `empty-state` when the list is empty.",
  whenToUseZh:
    "一组并列的内容缩略，需要点开看完整详情，例如文章、项目或相册条目。内容本身就是页面主体时不要把它包成卡片；只需要一个指标读数时用 metric-card；列表为空时用 empty-state。",
} satisfies ComponentDefinition;
