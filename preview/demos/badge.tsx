/**
 * Badge 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Check, CircleX, Clock, File, TriangleAlert } from "lucide-react";
import { Badge } from "../../registry/uiora/badge/badge";
import { Button } from "../../registry/uiora/button/button";

export function BadgeStates() {
  const [approved, setApproved] = React.useState(false);

  return (
    <div className="s-badge-demo">
      <div className="s-badge-rows">
        <fieldset className="s-badge-row s-badge-preview" aria-label="Large">
          <Badge size="lg">Design system</Badge>
          <Badge size="lg" tone="info">
            Beta
          </Badge>
          <Badge size="lg" tone="success">
            Paid
          </Badge>
          <Badge size="lg" tone="warning">
            Trial ends soon
          </Badge>
          <Badge size="lg" tone="danger">
            Overdue
          </Badge>
        </fieldset>

        <fieldset className="s-badge-row s-badge-preview" aria-label="Medium">
          <Badge icon={<File />}>Draft</Badge>
          <Badge
            tone={approved ? "success" : "info"}
            icon={approved ? <Check /> : <Clock />}
          >
            {approved ? "Approved" : "In review"}
          </Badge>
          <Badge tone="success" icon={<Check />}>
            Ready
          </Badge>
          <Badge tone="warning" icon={<TriangleAlert />}>
            Needs attention
          </Badge>
          <Badge tone="danger" icon={<CircleX />}>
            Failed
          </Badge>
        </fieldset>

        <fieldset className="s-badge-row s-badge-preview" aria-label="Small">
          <Badge size="sm" dot>
            Archived
          </Badge>
          <Badge size="sm" tone="info" dot>
            Syncing
          </Badge>
          <Badge size="sm" tone="success" dot>
            Live
          </Badge>
          <Badge size="sm" tone="warning" dot>
            Delayed
          </Badge>
          <Badge size="sm" tone="danger" dot>
            Down
          </Badge>
        </fieldset>

        <fieldset
          className="s-badge-row s-badge-preview"
          aria-label="Method tags"
        >
          <Badge color="teal" className="s-badge-method">
            GET
          </Badge>
          <Badge color="sky" className="s-badge-method">
            POST
          </Badge>
          <Badge color="orchid" className="s-badge-method">
            PUT
          </Badge>
          <Badge color="violet" className="s-badge-method">
            PATCH
          </Badge>
          <Badge color="rose" className="s-badge-method">
            DELETE
          </Badge>
        </fieldset>
      </div>

      <Button
        variant="secondary"
        size="sm"
        aria-pressed={approved}
        onClick={() => setApproved((value) => !value)}
      >
        {approved ? "Reopen review" : "Approve review"}
      </Button>
    </div>
  );
}
