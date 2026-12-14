/**
 * TocProgress 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { TocProgress } from "../../registry/uiora/toc-progress/toc-progress";
import type { TocProgressItem } from "../../registry/uiora/toc-progress/toc-progress";

const tocItems: TocProgressItem[] = [
  { id: "toc-why", label: "为什么关注冷启动" },
  { id: "toc-measure", label: "测量启动过程" },
  { id: "toc-trace", label: "追踪每个阶段", level: 2 },
  { id: "toc-phases", label: "时间花在哪里", level: 2 },
  { id: "toc-resolve", label: "模块解析", level: 3 },
  { id: "toc-lazy", label: "按需加载" },
  { id: "toc-split", label: "拆分产物", level: 2 },
  { id: "toc-result", label: "结果" },
];

const tocSections: { id: string; level: 1 | 2 | 3; title: string; body: string[]; code?: string }[] = [
  {
    id: "toc-why",
    level: 1,
    title: "为什么关注冷启动",
    body: [
      "每次结账都会在支付面板出现前运行一次定价函数。热实例上它 38 毫秒就返回，冷实例在第 95 百分位要 1.9 秒，而三月里有九分之一的请求落在冷实例上。",
      "慢请求并不是均匀分布的。它们集中在一次发布后的第一次结账，以及夜间休眠的区域，恰好是商家最可能在看着的时候。",
    ],
  },
  {
    id: "toc-measure",
    level: 1,
    title: "测量启动过程",
    body: [
      "看不见就修不好，所以第一周全部用来加追踪。每个实例现在上报四个时间点：进程启动、运行时就绪、首个 import 解析完成、首个响应写出。",
      "我们对每一个冷请求采样，三天就拿到了四万次启动，足够按区域、发布与内存规格拆分。",
    ],
  },
  {
    id: "toc-trace",
    level: 2,
    title: "追踪每个阶段",
    body: ["时间点写进已有的请求日志，而不是新开管道。这样改动只有四十行，还能在同一条查询里对比冷热请求。"],
  },
  {
    id: "toc-phases",
    level: 2,
    title: "时间花在哪里",
    body: [
      "运行时启动只占 180 毫秒。其余几乎都在我们自己的代码运行之前：解析并求值 1400 个模块，大多是被两个只调用一次就再没用过的 SDK 拖进来的。",
      "内存规格几乎不重要。翻倍只换来 90 毫秒，说明启动在等文件系统而不是处理器。",
    ],
  },
  {
    id: "toc-resolve",
    level: 3,
    title: "模块解析",
    body: ["仅解析就花了 610 毫秒，因为每次 import 都要向上翻六层目录找包清单。把函数打成单文件后这段路彻底消失。"],
    code: `boot.mark("runtime-ready");
const pricing = await import("./pricing");
boot.mark("first-import");`,
  },
  {
    id: "toc-lazy",
    level: 1,
    title: "按需加载",
    body: ["打包解决了查找，但求值仍然慢。答案是不要在请求可能用不到的地方做求值。"],
  },
  {
    id: "toc-split",
    level: 2,
    title: "拆分产物",
    body: ["入口从 2.3 MB 降到 190 KB，税务、汇率与风控拆成三个分块，五次结账里只有一次会用到。"],
  },
  {
    id: "toc-result",
    level: 1,
    title: "结果",
    body: [
      "冷启动在第 95 百分位从 1.9 秒降到 740 毫秒，减少 61%，冷实例承担的请求从九分之一降到四十分之一，热请求的延迟没有变化。",
      "发布后首次请求的结账放弃率在一个月里从 6.1% 降到 4.4%。",
    ],
  },
];

export function ArticleToc() {
  const articleRef = React.useRef<HTMLElement>(null);
  return (
    <div className="s-toc-demo">
      <section className="s-toc-article" ref={articleRef} aria-label="文章">
        <article className="s-toc-content">
          <header className="s-toc-header">
            <h3 className="s-toc-title">我们把结账冷启动缩短了 61%</h3>
            <p className="s-toc-byline">平台团队 · 2026 年 9 月 18 日</p>
          </header>
          {tocSections.map((section) => (
            <section key={section.id} className="s-toc-section" data-level={section.level}>
              {section.level === 1 ? (
                <h4 id={section.id} className="s-toc-heading">
                  {section.title}
                </h4>
              ) : section.level === 2 ? (
                <h5 id={section.id} className="s-toc-heading">
                  {section.title}
                </h5>
              ) : (
                <h6 id={section.id} className="s-toc-heading">
                  {section.title}
                </h6>
              )}
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.code ? (
                <pre className="s-toc-code">
                  <code>{section.code}</code>
                </pre>
              ) : null}
            </section>
          ))}
        </article>
      </section>
      <aside className="s-toc-aside">
        <TocProgress
          items={tocItems}
          scrollContainer={articleRef}
          offset={24}
          readingTime={7}
          title="本页内容"
          formatTimeLeft={(minutes) => `还剩 ${minutes} 分钟`}
          doneLabel="读完了"
        />
      </aside>
    </div>
  );
}
