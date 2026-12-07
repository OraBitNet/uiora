import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocsShell } from "@/components/site/docs-shell";
import { Examples } from "@/components/site/examples";
import { CodeBlock, InstallCommand } from "@/components/site/code-block";
import { a11y } from "@/content/a11y";
import { props } from "@/content/props";
import { componentItems, getRegistryItem } from "@/registry/registry";

function fileLabel(type: string) {
  if (type === "registry:ui") return "组件源码";
  if (type === "registry:lib") return "工具函数";
  return "样式（CSS Modules）";
}

export function generateStaticParams() {
  return componentItems.map((item) => ({ slug: item.name }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getRegistryItem(slug);
  if (!item) return {};

  return {
    title: item.title,
    description: item.description,
  };
}

export default async function ComponentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getRegistryItem(slug);

  if (!item) {
    notFound();
  }

  const rows = props[slug] ?? [];
  const notes = a11y[slug] ?? [];
  const entry = item.files.find((file) => file.type === "registry:ui");
  const importName = item.title.replace(/\s+/g, "");
  const importSnippet = entry
    ? `import { ${importName} } from "@/${entry.target.replace(/\.tsx$/, "")}";`
    : null;

  return (
    <DocsShell>
      <div className="s-page-head">
        <h1 className="s-h1">{item.title}</h1>
        <p className="s-lede">{item.description}</p>
        {item.whenToUse ? (
          <p className="s-body">{item.whenToUse}</p>
        ) : null}
      </div>

      <section className="s-section">
        <h2 className="s-h3">安装</h2>
        <InstallCommand command={`npx shadcn@latest add @uiora/${item.name}`} />
        <p className="s-small">
          首次使用需要先登记 registry，并安装一次 foundation 提供 token，见
          <Link href="/docs"> 安装指南</Link>。
        </p>
      </section>

      <section className="s-section">
        <h2 className="s-h3">文件位置</h2>
        <p className="s-body">
          安装会把这个组件放进独立目录，源码与样式相邻，之后就是你可以直接修改的文件。
        </p>
        <div className="s-table-wrap">
          <table className="s-table">
            <thead>
              <tr>
                <th scope="col">文件</th>
                <th scope="col">说明</th>
              </tr>
            </thead>
            <tbody>
              {item.files.map((file) => (
                <tr key={file.target}>
                  <td>
                    <code>{file.target}</code>
                  </td>
                  <td>{fileLabel(file.type)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {importSnippet ? <CodeBlock code={importSnippet} /> : null}
      </section>

      <section className="s-section">
        <Examples slug={slug} />
      </section>

      {notes.length > 0 ? (
        <section className="s-section">
          <h2 className="s-h3">可访问性</h2>
          <ul className="s-list">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {rows.length > 0 ? (
        <section className="s-section">
          <h2 className="s-h3">Props</h2>
          <div className="s-table-wrap">
            <table className="s-table">
              <thead>
                <tr>
                  <th scope="col">属性</th>
                  <th scope="col">类型</th>
                  <th scope="col">默认</th>
                  <th scope="col">说明</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    <td>
                      <code>{row.name}</code>
                    </td>
                    <td>
                      <code>{row.type}</code>
                    </td>
                    <td>{row.defaultValue ?? "无"}</td>
                    <td>{row.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </DocsShell>
  );
}
