/**
 * LiveVisitors 演示（预览专用，不进 registry files）。
 */
import { LiveVisitors } from "../../registry/uiora/live-visitors/live-visitors";
import "./live-visitors.demo.css";

export function LiveVisitorsDemo() {
  return (
    <div className="lv-demo">
      <LiveVisitors label={(count) => count === 1 ? "person online" : "people online"} />
    </div>
  );
}
