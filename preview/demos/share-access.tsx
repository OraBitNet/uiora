/**
 * ShareAccess 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { FileText, Share2 } from "lucide-react";
import { ShareAccess } from "../../registry/uiora/share-access/share-access";

export function ShareDialog() {
  const [open, setOpen] = React.useState(true);

  return (
    <div className="s-share-demo">
      <div className="s-share-bar">
        <span className="s-share-doc">
          <FileText size={18} />
        </span>
        <span className="s-share-name">Q3 launch plan</span>
        <button
          type="button"
          className="s-share-action"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Share2 size={16} aria-hidden="true" />
          Share
        </button>
      </div>
      <div className="s-share-stage">
        <div
          className="s-share-popover"
          data-open={open}
          aria-hidden={!open}
          inert={!open || undefined}
        >
          <ShareAccess
            title="Q3 launch plan"
            defaultMembers={[
              { id: "jasmine", email: "jasmine.brooks@fieldwork.example", name: "Jasmine Brooks", src: "/avatars/jasmine.svg", role: "owner" },
              { id: "nathan", email: "nathan.cole@fieldwork.example", name: "Nathan Cole", src: "/avatars/nathan.svg", role: "editor" },
              { id: "chloe", email: "chloe.nguyen@fieldwork.example", name: "Chloe Nguyen", src: "/avatars/chloe.svg", role: "commenter" },
              { id: "daniel", email: "daniel.kim@fieldwork.example", name: "Daniel Kim", role: "viewer" },
            ]}
            directory={[
              { email: "maya.chen@fieldwork.example", name: "Maya Chen" },
              { email: "liam.ortiz@fieldwork.example", name: "Liam Ortiz" },
              { email: "sara.park@fieldwork.example", name: "Sara Park" },
            ]}
            link="https://ui.orabit.net/d/q3-launch-plan"
            selfId="jasmine"
            onInvite={() => new Promise((resolve) => setTimeout(resolve, 900))}
            onCopyLink={() => new Promise((resolve) => setTimeout(resolve, 400))}
            onDone={() => setOpen(false)}
          />
        </div>
      </div>
    </div>
  );
}
