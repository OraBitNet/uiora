/**
 * EmptyState 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { FolderCheck, Inbox, Search, Star } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { EmptyState } from "../../registry/uiora/empty-state/empty-state";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

export function SavedViewsEmpty() {
  const [created, setCreated] = React.useState(false);

  return (
    <div className="s-cards-canvas">
      <EmptyState
        label="Saved views"
        icon={created ? <FolderCheck width={24} height={24} strokeWidth={1.75} /> : undefined}
        title={created ? "View created" : "No saved views"}
        description={
          created
            ? "Launch review is saved with your current filters."
            : "Create a view to keep your favorite filters close at hand."
        }
        action={
          created ? (
            <Button size="sm" variant="secondary" onClick={() => setCreated(false)}>
              Undo
            </Button>
          ) : (
            <Button size="sm" onClick={() => setCreated(true)}>
              Create view
            </Button>
          )
        }
      />
    </div>
  );
}

const emptyStates = [
  {
    value: "saved",
    label: "Saved",
    icon: <Star width={24} height={24} strokeWidth={1.75} />,
    title: "No saved views",
    description: "Create a view to keep your favorite filters close at hand.",
    actionLabel: "Create view",
    done: {
      icon: <FolderCheck width={24} height={24} strokeWidth={1.75} />,
      title: "View created",
      description: "Launch review is saved with your current filters.",
    },
  },
  {
    value: "results",
    label: "Results",
    icon: <Search width={24} height={24} strokeWidth={1.75} />,
    title: "No matching records",
    description: "Try a different search or clear the current filters.",
    actionLabel: "Clear filters",
    done: {
      icon: <Search width={24} height={24} strokeWidth={1.75} />,
      title: "Filters cleared",
      description: "Every record in the workspace is showing again.",
    },
  },
  {
    value: "inbox",
    label: "Inbox",
    icon: <Inbox width={24} height={24} strokeWidth={1.75} />,
    title: "You are all caught up",
    description: "New mentions and review requests will appear here.",
    actionLabel: undefined,
    done: undefined,
  },
];

export function EmptyStateSwap() {
  const [state, setState] = React.useState("saved");
  const [done, setDone] = React.useState(false);
  const current = emptyStates.find((item) => item.value === state) ?? emptyStates[0];
  const resolved = done ? current.done : undefined;

  const select = (next: string) => {
    setState(next);
    setDone(false);
  };

  return (
    <div className="s-cards-empty-stage">
      <SegmentedControl
        label="State"
        options={emptyStates.map(({ value, label }) => ({ value, label }))}
        value={state}
        onValueChange={select}
      />
      <EmptyState
        label="Saved views"
        icon={resolved ? resolved.icon : current.icon}
        title={resolved ? resolved.title : current.title}
        description={resolved ? resolved.description : current.description}
        action={
          resolved ? (
            <Button size="sm" variant="secondary" onClick={() => setDone(false)}>
              Undo
            </Button>
          ) : current.actionLabel ? (
            <Button size="sm" onClick={() => setDone(true)}>
              {current.actionLabel}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
