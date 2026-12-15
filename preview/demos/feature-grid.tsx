/**
 * FeatureGrid 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 * 展示块级内容如何在 iframe 中独立渲染，站点只负责提供视口。
 */
import { FeatureGrid } from "../../registry/uiora/blocks/feature-grid/feature-grid";

export function Default() {
  return <FeatureGrid />;
}
