import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/registry/uiora/card/card";
import { Button } from "@/registry/uiora/button/button";
import { InstallCommand } from "@/components/site/code-block";
import { HeroPreview } from "@/components/site/hero-preview";
import { componentItems } from "@/registry/registry";

const PRINCIPLES = [
  {
    title: "语义 token，不是色值",
    description:
      "组件里没有一处十六进制颜色。颜色只用 background、surface、border、accent 这些角色，主题只是同一个角色的另一次赋值。",
  },
  {
    title: "源码装进你的仓库",
    description:
      "通过 shadcn registry 安装，文件落在 components/uiora/ 的对应目录里。想改就改，不受上游版本绑架，也不需要覆盖样式。",
  },
  {
    title: "克制的基础集",
    description:
      "基础组件覆盖动作、表单、状态、容器与浮层。缺的部分先用现有组件组合，确认重复出现三次之后再提取。",
  },
];

export default function HomePage() {
  return (
    <>
      <div className="s-wrap">
        <section className="s-hero">
          <h1 className="s-display">一套 token 决定整个界面的样子</h1>
          <p className="s-lede">
            uiora 把颜色、字号、间距、圆角与动效收进一份 foundation.css，
            组件只消费语义 token。浅色、深色与八种强调色是同一套规则的不同取值，
            切换只需要改 html 上的一个属性。
          </p>
          <InstallCommand command="npx shadcn@latest add @uiora/button" />
          <div className="s-hero-actions">
            <Button asChild>
              <Link href="/components">浏览组件</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/docs">安装指南</Link>
            </Button>
          </div>
          <p className="s-small">
            首次使用先在 components.json 里登记 registry，并在根布局导入
            foundation.css。
          </p>
        </section>
      </div>

      <div className="s-wrap">
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            paddingBottom: "var(--space-8)",
          }}
        >
          <HeroPreview />
        </div>
      </div>

      <div className="s-wrap">
        <section className="s-section">
          <h2 className="s-h2">三件必须一致的事</h2>
          <div className="s-grid">
            {PRINCIPLES.map((item) => (
              <Card key={item.title}>
                <CardHeader>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="s-section">
          <div
            className="s-row"
            style={{ justifyContent: "space-between" }}
          >
            <h2 className="s-h2">组件</h2>
            <Link href="/components" className="s-small">
              全部 {componentItems.length} 个
            </Link>
          </div>
          <div className="s-grid">
            {componentItems.map((item) => (
              <Link
                key={item.name}
                href={`/components/${item.name}`}
                className="s-tile"
              >
                <span className="s-tile-name">{item.title}</span>
                <span className="s-tile-desc">{item.description}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
