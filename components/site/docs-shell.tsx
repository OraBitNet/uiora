import type { ReactNode } from "react";
import { SideNav } from "./side-nav";

export function DocsShell({ children }: { children: ReactNode }) {
  return (
    <div className="s-wrap s-docs">
      <SideNav />
      <main className="s-main">{children}</main>
    </div>
  );
}
