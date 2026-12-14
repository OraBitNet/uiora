/**
 * ResizablePanels 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  ResizablePanel,
  ResizablePanels,
} from "../../registry/uiora/resizable-panels/resizable-panels";

function PaneMock({ label, width, lines }: { label: string; width: string; lines: number[] }) {
  return (
    <div className="s-expand-rz-pane">
      <div className="s-expand-rz-top">
        <span className="s-expand-rz-label">{label}</span>
        <span className="s-expand-rz-width" aria-hidden="true">
          {width}
        </span>
      </div>
      <div className="s-expand-rz-lines" aria-hidden="true">
        {lines.map((lineWidth) => (
          <span
            key={lineWidth}
            className="s-expand-rz-line"
            style={{ width: `${lineWidth}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function ThreeColumns() {
  const windowRef = React.useRef<HTMLDivElement>(null);
  const [shares, setShares] = React.useState([24, 46, 30]);
  const [width, setWidth] = React.useState(0);

  React.useEffect(() => {
    const node = windowRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      setWidth(node.clientWidth);
    });
    observer.observe(node);
    setWidth(node.clientWidth);
    return () => {
      observer.disconnect();
    };
  }, []);

  const px = (share: number) => (width ? `${Math.round((share / 100) * (width - 2))} px` : "");

  return (
    <div className="s-expand-rz-demo">
      <div className="s-expand-rz-window" ref={windowRef}>
        <ResizablePanels label="三栏布局" onLayoutChange={setShares}>
          <ResizablePanel
            id="sidebar"
            label="侧栏"
            defaultSize={24}
            minSize={96}
            collapsible
            className="s-expand-rz-side"
          >
            <PaneMock label="侧栏" width={px(shares[0])} lines={[70, 52, 64]} />
          </ResizablePanel>
          <ResizablePanel id="content" label="内容" defaultSize={46} minSize={140}>
            <PaneMock label="内容" width={px(shares[1])} lines={[88, 76, 82, 54]} />
          </ResizablePanel>
          <ResizablePanel
            id="details"
            label="详情"
            defaultSize={30}
            minSize={120}
            className="s-expand-rz-side"
          >
            <PaneMock label="详情" width={px(shares[2])} lines={[62, 80, 46]} />
          </ResizablePanel>
        </ResizablePanels>
      </div>
    </div>
  );
}
