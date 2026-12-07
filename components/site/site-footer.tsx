import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="s-footer">
      <div className="s-wrap s-footer-inner">
        <span>uiora · 通过 shadcn registry 分发，代码归你所有</span>
        <span className="s-row">
          <Link href="/docs">安装</Link>
          <Link href="/docs/theming">主题</Link>
          <Link href="/docs/accessibility">可访问性</Link>
          <Link href="/design">设计规范</Link>
          <Link href="/components">组件</Link>
        </span>
      </div>
    </footer>
  );
}
