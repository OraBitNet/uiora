/**
 * Skeleton 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Skeleton } from "../../registry/uiora/skeleton/skeleton";

export function ProjectSkeleton() {
  const [loading, setLoading] = React.useState(true);
  const timer = React.useRef<number | undefined>(undefined);

  React.useEffect(() => {
    timer.current = window.setTimeout(() => setLoading(false), 1600);
    return () => window.clearTimeout(timer.current);
  }, []);

  const reload = () => {
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => setLoading(false), 1600);
  };

  return (
    <div className="s-progress-canvas">
      <div className="s-progress-skeleton">
        <Skeleton avatar label="Loading project summary" loading={loading}>
          <div className="s-progress-skeleton-loaded">
            <img className="s-avatar" src="/avatars/jasmine.svg" alt="" />
            <div>
              <strong>Quarterly launch</strong>
              <p>Emma shared the final interaction pass. Three files are ready for review.</p>
            </div>
          </div>
        </Skeleton>
        <div className="s-progress-skeleton-footer">
          <span className="s-progress-muted" aria-live="polite">
            {loading ? "Loading project summary" : "Updated just now"}
          </span>
          <button type="button" className="s-progress-quiet" onClick={reload}>
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}
