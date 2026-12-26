/**
 * InstallSnippet 演示（预览专用，不进 registry files）。
 */
import { InstallSnippet } from "../../registry/uiora/install-snippet/install-snippet";
import "./install-snippet.demo.css";

export function SdkQuickstart() {
  return (
    <div className="is-demo">
      <InstallSnippet title="Set up Pulse" description={null} version={null} />
    </div>
  );
}
