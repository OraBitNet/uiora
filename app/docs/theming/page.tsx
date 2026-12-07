import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/components/site/docs-shell";
import { CodeBlock } from "@/components/site/code-block";

export const metadata: Metadata = {
  title: "主题与 token",
  description:
    "uiora 的颜色、字体、间距、圆角与动效都由 foundation.css 的语义 token 决定。",
};

const themeSnippet = `<html lang="zh-CN" data-theme="light" data-accent="neutral">`;

const overrideSnippet = `:root {
  /* 自定义强调色：四个角色一起覆盖 */
  --accent: #7747ff;
  --accent-strong: #5528ce;
  --accent-subtle: rgb(119 71 255 / 0.13);
  --accent-foreground: var(--background);

  /* 换控件圆角 */
  --radius-control: 12px;
}`;

const importSnippet = `/* 先加载你自己的 theme，再加载 foundation，语义角色才会生效 */
@import "./theme.css";
@import "@/components/uiora/foundation.css";`;

const COLORS = [
  { name: "--background", note: "页面底色" },
  { name: "--surface", note: "卡片、输入框" },
  { name: "--surface-raised", note: "浮层、菜单" },
  { name: "--surface-muted", note: "次级区域与 hover" },
  { name: "--foreground", note: "主要文字" },
  { name: "--text-secondary", note: "说明文字" },
  { name: "--text-muted", note: "占位与辅助" },
  { name: "--border", note: "默认分割线" },
  { name: "--border-strong", note: "输入框边框" },
  { name: "--accent", note: "强调与主操作" },
  { name: "--accent-strong", note: "强调的按下与 hover" },
  { name: "--accent-subtle", note: "强调底色" },
  { name: "--success", note: "成功" },
  { name: "--warning", note: "需要关注" },
  { name: "--danger", note: "失败与破坏性操作" },
];

export default function ThemingPage() {
  return (
    <DocsShell>
      <div className="s-page-head">
        <h1 className="s-h1">主题与 token</h1>
        <p className="s-lede">
          组件里没有一处十六进制颜色。颜色、字体、间距、圆角与动效都是
          foundation.css 里的语义角色，主题只是同一组角色的另一次赋值。
        </p>
      </div>

      <section className="s-section">
        <h2 className="s-h3">两个开关</h2>
        <p className="s-body">
          data-theme 控制浅色与深色，data-accent 控制强调色。八个强调色：
          neutral、violet、blue、green、amber、orange、coral、rose。
        </p>
        <CodeBlock code={themeSnippet} />
        <p className="s-small">
          深色值是为深色单独调过的，不是把浅色反相。运行时切换只需要改 html 上的属性，
          不需要重新挂载组件。
        </p>
      </section>

      <section className="s-section">
        <h2 className="s-h3">颜色角色</h2>
        <p className="s-body">
          组件只引用角色名。要改颜色，改角色，不要覆盖组件内部的类名。
        </p>
        <div className="s-table-wrap">
          <table className="s-table">
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">用途</th>
              </tr>
            </thead>
            <tbody>
              {COLORS.map((token) => (
                <tr key={token.name}>
                  <td>
                    <code>{token.name}</code>
                  </td>
                  <td>{token.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">字体与排版</h2>
        <div className="s-stack">
          <p className="s-body">
            --font-body 用于正文，--font-display 用于标题，--font-mono 用于代码。
            前两者优先读取 --font-inter 与 --font-geist，缺失时退回系统字体。
          </p>
          <p className="s-body">
            字号从 --text-xs 到 --text-5xl，行高用 --leading-*，字距用 --tracking-*。
            不要在业务样式里写 13px 这样的固定字号。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">间距、圆角与动效</h2>
        <div className="s-stack">
          <p className="s-body">
            间距是 4px 网格：--space-1 到 --space-16。控件高度只有
            --control-height-sm / md / lg 三档。
          </p>
          <p className="s-body">
            圆角按同心关系分四档：--radius-sm、--radius-control、--radius-panel、
            --radius-surface。
          </p>
          <p className="s-body">
            动效只用 --duration-fast / base / slow 与 --ease-out / ease-in-out；
            按钮族另外使用 --duration-standard、--duration-spring 与 --ease-spring。
            所有动画都必须有 prefers-reduced-motion 分支。
          </p>
        </div>
      </section>

      <section className="s-section">
        <h2 className="s-h3">覆盖方式</h2>
        <p className="s-body">
          在自己的主题样式里覆盖 token，并确保 foundation.css 在它之后加载。
          只改角色值，不改组件文件。
        </p>
        <CodeBlock code={overrideSnippet} />
        <p className="s-body">
          强调色由 data-accent 提供八种预设；需要自定义时，同时覆盖 --accent、
          --accent-strong、--accent-subtle 与 --accent-foreground 四个角色。
        </p>
        <CodeBlock code={importSnippet} />
        <p className="s-small">
          想看每个 token 的实际效果：<Link href="/design">打开设计页</Link>。
        </p>
      </section>
    </DocsShell>
  );
}
