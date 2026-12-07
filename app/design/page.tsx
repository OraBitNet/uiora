import type { Metadata } from "next";
import { DocsShell } from "@/components/site/docs-shell";
import { AccentPicker } from "@/components/site/accent-picker";

export const metadata: Metadata = {
  title: "设计",
  description: "uiora 的 token：颜色、字体、间距、圆角、控件高度与动效。",
};

const COLORS = [
  { name: "--background", note: "页面底色" },
  { name: "--surface", note: "卡片、输入框" },
  { name: "--surface-raised", note: "浮层、菜单" },
  { name: "--surface-muted", note: "次级区域" },
  { name: "--foreground", note: "主要文字" },
  { name: "--text-secondary", note: "说明文字" },
  { name: "--text-muted", note: "占位与辅助" },
  { name: "--border", note: "默认分割线" },
  { name: "--border-strong", note: "输入框边框" },
  { name: "--accent", note: "强调与主操作" },
  { name: "--accent-subtle", note: "强调底色" },
  { name: "--success", note: "成功" },
  { name: "--warning", note: "需要关注" },
  { name: "--danger", note: "失败与破坏性操作" },
];

const TYPE = [
  { name: "--text-5xl", size: "72px", sample: "语义 token" },
  { name: "--text-3xl", size: "36px", sample: "区块标题" },
  { name: "--text-xl", size: "22px", sample: "卡片标题" },
  { name: "--text-base", size: "16px", sample: "正文与标签" },
  { name: "--text-sm", size: "14px", sample: "辅助说明" },
  { name: "--text-xs", size: "12px", sample: "最小的标记文字" },
];

const SPACING = [
  { name: "--space-1", value: "4px" },
  { name: "--space-2", value: "8px" },
  { name: "--space-3", value: "12px" },
  { name: "--space-4", value: "16px" },
  { name: "--space-5", value: "20px" },
  { name: "--space-6", value: "24px" },
  { name: "--space-8", value: "32px" },
  { name: "--space-10", value: "40px" },
  { name: "--space-12", value: "48px" },
  { name: "--space-16", value: "64px" },
  { name: "--space-20", value: "80px" },
  { name: "--space-24", value: "96px" },
];

const METRICS = [
  { label: "圆角 · 控件", value: "--radius-control 18px" },
  { label: "圆角 · 面板", value: "--radius-panel 26px" },
  { label: "圆角 · 卡片", value: "--radius-surface 34px" },
  { label: "控件高度 · sm", value: "--control-height-sm 36px" },
  { label: "控件高度 · md", value: "--control-height-md 44px" },
  { label: "控件高度 · lg", value: "--control-height-lg 50px" },
  { label: "动效 · 快", value: "--duration-fast 160ms" },
  { label: "动效 · 常规", value: "--duration-base 200ms" },
  { label: "动效 · 标准", value: "--duration-standard 240ms" },
  { label: "动效 · 弹簧", value: "--duration-spring 580ms" },
  { label: "缓动", value: "--ease-out" },
  { label: "缓动 · 弹簧", value: "--ease-spring" },
];

export default function DesignPage() {
  return (
    <DocsShell>
      <div className="s-page-head">
        <h1 className="s-h1">设计</h1>
        <p className="s-lede">
          所有取值都写在 foundation.css 里，组件只引用角色名。改一个 token，
          整个界面跟着变，包括深色模式与强调色。
        </p>
      </div>

      <section className="s-section">
        <h2 className="s-h3">强调色</h2>
        <p className="s-body">
          强调色是一个色相加一个饱和度，切换 html 上的
          <code className="s-mono"> data-accent </code>
          就会重新推导整套 accent 取值。高亮只用在选中项、主操作和最重要的那一个数据上。
        </p>
        <AccentPicker />
      </section>

      <section className="s-section">
        <h2 className="s-h3">颜色</h2>
        <p className="s-body">
          只用语义角色，不用色阶。切换深色模式时，这些角色是另一组取值，组件不需要知道。
        </p>
        <div className="s-swatches">
          {COLORS.map((color) => (
            <div key={color.name} className="s-swatch">
              <div
                className="s-swatch-chip"
                style={{ backgroundColor: `var(${color.name})` }}
              />
              <span className="s-swatch-name">{color.name}</span>
              <span className="s-small">{color.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">字体</h2>
        <p className="s-body">
          标题用 Geist，正文与控件用 Inter。字重只有 400 与 500，层级来自字号、
          颜色和间距，不来自加粗。
        </p>
        <div>
          {TYPE.map((row) => (
            <div key={row.name} className="s-type-row">
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: `var(${row.name})`,
                  letterSpacing: "var(--tracking-display)",
                  lineHeight: "var(--leading-display)",
                }}
              >
                {row.sample}
              </span>
              <span className="s-swatch-name">
                {row.name} · {row.size}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">间距</h2>
        <p className="s-body">
          4px 网格。组内用 12 到 16，区块之间 24，长内容段之间 32 到 48。
        </p>
        <div className="s-metrics">
          {SPACING.map((row) => (
            <div key={row.name} className="s-metric">
              <div className="s-metric-label">{row.value}</div>
              <div className="s-metric-value">{row.name}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">圆角、控件与动效</h2>
        <p className="s-body">
          嵌套圆角等于外圆角减去内边距，两条曲线才会平行。动效只用来解释变化：
          位移和透明度，位移不超过 4px。
        </p>
        <div className="s-metrics">
          {METRICS.map((row) => (
            <div key={row.label} className="s-metric">
              <div className="s-metric-label">{row.label}</div>
              <div className="s-metric-value">{row.value}</div>
            </div>
          ))}
        </div>
      </section>
    </DocsShell>
  );
}
