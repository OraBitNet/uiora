import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/components/site/docs-shell";

export const metadata: Metadata = {
  title: "可访问性",
  description:
    "uiora 的键盘焦点、屏幕阅读器、加载态与 reduced motion 约定。",
};

const STATES = [
  "默认",
  "hover",
  "focus-visible",
  "active",
  "disabled",
  "loading",
  "错误",
  "空内容",
  "超长文本",
  "390px 宽度",
  "深色模式",
];

export default function AccessibilityPage() {
  return (
    <DocsShell>
      <div className="s-page-head">
        <h1 className="s-h1">可访问性</h1>
        <p className="s-lede">
          可访问性不是附加项，而是组件能否交付的一部分。下面这些约定同时适用于
          库源码与使用组件的业务代码。
        </p>
      </div>

      <section className="s-section">
        <h2 className="s-h3">键盘焦点</h2>
        <div className="s-stack">
          <p className="s-body">
            foundation.css 用 :focus-visible 统一提供 2px 焦点环。组件内部不再画第二套，
            也不要给可聚焦控件写 outline: none。
          </p>
          <p className="s-body">
            每个交互都必须能用 Tab 到达、用 Enter 或 Space 触发。菜单与提示浮层
            由 Radix 驱动，方向键、typeahead 与关闭后的焦点归还已经处理好。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">名称与图标</h2>
        <div className="s-stack">
          <p className="s-body">
            每个控件都要有可读名称：优先使用可见标签，没有可见标签时用 aria-label。
            错误状态用 aria-invalid 标记，并把错误文案与控件关联。
          </p>
          <p className="s-body">
            纯装饰图标加 aria-hidden="true"，图标按钮必须有 aria-label。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">浮层与菜单</h2>
        <div className="s-stack">
          <p className="s-body">
            菜单使用 role="menu" 与 menuitem，触发器标注 aria-haspopup 与
            aria-expanded。打开后焦点进入第一个可用项，Escape 关闭并把焦点还给触发器。
          </p>
          <p className="s-body">
            会锁定背景滚动的模态浮层需要把焦点限制在内部。关闭按钮要有可读的
            aria-label，关闭后焦点回到触发元素。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">加载态</h2>
        <div className="s-stack">
          <p className="s-body">
            Button 的 loading 使用 aria-disabled 标记不可用，并在 click 中阻止默认行为，
            因此键盘焦点不会在提交过程中丢回 body。
          </p>
          <p className="s-body">
            加载时保留原标签或提供可读文案，不要让按钮只剩一个转圈图标。
            aria-busy 用来说明当前区域仍在处理。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">动效</h2>
        <div className="s-stack">
          <p className="s-body">
            每个动画都要有 prefers-reduced-motion: reduce 分支：去掉位移、缩放与循环，
            只保留必要的淡入淡出。加载指示可以继续转，但应降低速度。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">状态矩阵</h2>
        <p className="s-body">
          交付一个组件前，至少确认这些状态都有设计，而不是只做正常路径：
        </p>
        <ul className="s-list">
          {STATES.map((state) => (
            <li key={state}>{state}</li>
          ))}
        </ul>
      </section>

      <section className="s-section">
        <h2 className="s-h3">自检清单</h2>
        <ul className="s-list">
          <li>只用键盘走完主要流程，焦点顺序与视觉顺序一致。</li>
          <li>打开读屏器，确认控件有名称、状态与错误提示。</li>
          <li>深色模式下文字与背景仍然满足对比度。</li>
          <li>390px 宽度下没有横向滚动，长文本不会撑破容器。</li>
          <li>开启系统 reduced motion 后，页面不出现位移或缩放动画。</li>
        </ul>
        <p className="s-small">
          具体到每个组件的注意事项，见<Link href="/components">组件页</Link>
          底部的可访问性小节。
        </p>
      </section>
    </DocsShell>
  );
}
