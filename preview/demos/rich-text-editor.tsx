/**
 * RichTextEditor 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RichTextEditor } from "../../registry/uiora/rich-text-editor/rich-text-editor";
import type { RichTextEditorHandle, RichTextValue } from "../../registry/uiora/rich-text-editor/rich-text-editor";

const richTextSample =
  "<h2>冬季发布说明</h2><p>这一版把设置页拆成三个面板，并把快捷键收进 <strong>命令面板</strong>。</p><ul><li>新增批量导出</li><li>深色模式跟随系统</li></ul><blockquote><p>升级后旧链接会自动跳转。</p></blockquote>";

/** The editor emits one flat HTML line; the preview breaks it at block boundaries and indents the nesting. */
function formatHtml(html: string): string {
  const block = "p|h1|h2|h3|ul|ol|li|blockquote|pre|hr";
  const spaced = html
    .replace(new RegExp(`<(${block})(\\s[^>]*)?>`, "gi"), "\n<$1$2>")
    .replace(new RegExp(`</(${block})>`, "gi"), "</$1>\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
  let depth = 0;
  return spaced
    .split("\n")
    .map((line) => {
      const text = line.trim();
      if (!text) return "";
      if (/^<\//.test(text)) depth = Math.max(0, depth - 1);
      const out = `${"  ".repeat(depth)}${text}`;
      const name = /^<([a-z0-9]+)/i.exec(text)?.[1]?.toLowerCase();
      const closesItself = /\/>$/.test(text) || (name ? new RegExp(`</${name}>$`, "i").test(text) : false);
      if (name && !/^<\//.test(text) && !closesItself && !["hr", "br", "img"].includes(name)) depth += 1;
      return out;
    })
    .filter(Boolean)
    .join("\n");
}

export function EditorOutput() {
  const editor = React.useRef<RichTextEditorHandle>(null);
  const [value, setValue] = React.useState<RichTextValue>({
    html: "",
    markdown: "",
    text: "",
    empty: true,
  });
  const [history, setHistory] = React.useState({ canUndo: false, canRedo: false });
  const [format, setFormat] = React.useState<"markdown" | "html">("markdown");
  const [copied, setCopied] = React.useState(false);
  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const node = editor.current;
    if (node) {
      setValue({
        html: node.getHTML(),
        markdown: node.getMarkdown(),
        text: node.getText(),
        empty: !node.getText(),
      });
    }
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  function copy() {
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    const text = format === "markdown" ? value.markdown : formatHtml(value.html);
    void clipboard.writeText(text).then(() => {
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1600);
    }, () => undefined);
  }

  function reset() {
    editor.current?.setHTML(richTextSample);
    setFormat("markdown");
  }

  return (
    <div className="s-editor-demo">
      <div className="s-editor-demo-card">
        <div className="s-editor-demo-head">
          <div className="s-editor-demo-actions">
            <button type="button" disabled={!history.canUndo} onClick={() => editor.current?.undo()}>
              撤销
            </button>
            <button type="button" disabled={!history.canRedo} onClick={() => editor.current?.redo()}>
              重做
            </button>
            <button type="button" onClick={reset}>重置示例</button>
          </div>
          <span className="s-editor-demo-count">{value.text.replace(/\s/g, "").length} 字符</span>
        </div>
        <div className="s-editor-demo-body">
          <div className="s-editor-demo-writer">
            <RichTextEditor
              ref={editor}
              defaultValue={richTextSample}
              aria-label="发布说明"
              onChange={setValue}
              onHistoryChange={setHistory}
            />
          </div>
          <div className="s-editor-demo-output">
            <div className="s-editor-demo-outputBar">
              <div className="s-editor-demo-seg">
                <button type="button" aria-pressed={format === "markdown"} onClick={() => setFormat("markdown")}>
                  Markdown
                </button>
                <button type="button" aria-pressed={format === "html"} onClick={() => setFormat("html")}>
                  HTML
                </button>
              </div>
              <button type="button" className="s-editor-demo-copy" onClick={copy}>
                {copied ? "已复制" : "复制"}
              </button>
            </div>
            <pre className="s-editor-demo-source" aria-live="polite">
              {format === "markdown" ? value.markdown : formatHtml(value.html)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
