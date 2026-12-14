/**
 * AnnouncementBar 演示（预览专用，不进 registry files）。
 */
import {
  AnnouncementBar,
} from "../../registry/uiora/announcement-bar/announcement-bar";
import type { Announcement } from "../../registry/uiora/announcement-bar/announcement-bar";

const announcement: Announcement = {
  id: "fieldwork",
  message: "Fieldwork 4.0 is here: docs, plans, and cycles in one place",
  action: { label: "See what's new" },
};

export function FieldworkBanner() {
  return (
    <div className="s-msg-canvas">
      <div className="s-msg-announce">
        <AnnouncementBar
          messages={[announcement]}
          tone="inverted"
          dismissible
          label="Product announcements"
        />
        <div className="s-msg-announce-page" aria-hidden="true">
          <span className="s-msg-line is-wide" />
          <span className="s-msg-line" />
        </div>
      </div>
    </div>
  );
}
