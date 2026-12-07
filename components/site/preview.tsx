import type { ReactNode } from "react";

export function Preview({
  children,
  block = false,
}: {
  children: ReactNode;
  block?: boolean;
}) {
  return (
    <div className={block ? "s-preview s-preview-block" : "s-preview"}>
      {children}
    </div>
  );
}
