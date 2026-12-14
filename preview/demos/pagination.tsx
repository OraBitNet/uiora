/**
 * Pagination 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { motion } from "motion/react";
import { Pagination } from "../../registry/uiora/pagination/pagination";

export function ProjectPagination() {
  const [page, setPage] = React.useState(2);
  const pageSize = 10;
  const range = `${(page - 1) * pageSize + 1}–${page * pageSize}`;
  return (
    <div className="s-nav-pager-preview">
      <div className="s-nav-pager-stack">
        <p className="s-nav-pager-muted">
          显示项目{" "}
          <span className="s-nav-pager-range">
            <span className="s-nav-pager-sizer" aria-hidden="true">
              00–00
            </span>
            <motion.span
              key={range}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.15 }}
            >
              {range}
            </motion.span>
          </span>
        </p>
        <Pagination page={page} pageCount={5} onPageChange={setPage} label="项目分页" />
      </div>
    </div>
  );
}
