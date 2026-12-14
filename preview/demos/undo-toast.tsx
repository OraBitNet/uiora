/**
 * UndoToast 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Archive, Trash2 } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import {
  UndoToast,
  UndoToastRow,
  UndoToastRowAction,
} from "../../registry/uiora/undo-toast/undo-toast";

type InboxThread = {
  id: string;
  from: string;
  subject: string;
  snippet: string;
  time: string;
  tone: "amber" | "sky" | "green" | "violet" | "rose" | "teal";
};

const inboxThreads: InboxThread[] = [
  {
    id: "emma",
    from: "Emma Collins",
    subject: "Brand review moved to Thursday",
    snippet: "I pushed it to 2 pm so Daniel can join from Lisbon.",
    time: "9:41",
    tone: "amber",
  },
  {
    id: "daniel",
    from: "Daniel Kim",
    subject: "Invoice 2041 for September",
    snippet: "Updated with the corrected VAT number, same total.",
    time: "9:12",
    tone: "sky",
  },
  {
    id: "sofia",
    from: "Sofia Ramirez",
    subject: "Offsite rooms are confirmed",
    snippet: "All twelve rooms are held until Friday at noon.",
    time: "8:30",
    tone: "green",
  },
  {
    id: "marcus",
    from: "Marcus Johnson",
    subject: "Notes from the checkout crit",
    snippet: "Three small fixes and one bigger question about tax.",
    time: "Mon",
    tone: "violet",
  },
  {
    id: "olivia",
    from: "Olivia Bennett",
    subject: "Signed agreement attached",
    snippet: "Countersigned and filed. Welcome aboard.",
    time: "Sun",
    tone: "rose",
  },
  {
    id: "nathan",
    from: "Nathan Cole",
    subject: "Access to the design repo",
    snippet: "Approved for read access, ping me for write.",
    time: "Sat",
    tone: "teal",
  },
];

export function InboxUndo() {
  const [resetKey, setResetKey] = React.useState(0);
  const [items, setItems] = React.useState<InboxThread[]>(inboxThreads);
  const refill = () => {
    setItems(inboxThreads);
    setResetKey(key => key + 1);
  };
  return (
    <div className="s-msg-canvas">
      <div className="s-msg-undo-demo">
        <div className="s-msg-inbox">
          <div className="s-msg-inbox-head">
            <h3>Inbox</h3>
            {items.length === 0 ? (
              <Button variant="ghost" size="sm" onClick={refill}>
                Refill inbox
              </Button>
            ) : null}
          </div>
          <UndoToast
            key={resetKey}
            label="Archived conversations"
            getKey={thread => thread.id}
            items={items}
            onItemsChange={setItems}
            noun={["conversation", "conversations"]}
            empty="Nothing archived. Undo to bring it back."
            style={{ maxWidth: "none" }}
            renderItem={(thread, row) => (
              <UndoToastRow
                title={thread.from}
                description={thread.subject}
                snippet={thread.snippet}
                meta={thread.time}
                shortcuts={{ archive: "e", delete: "#" }}
                onShortcut={actionId => row.remove(actionId)}
                leading={<span className="s-msg-avatar" data-tone={thread.tone} />}
                actions={
                  <>
                    <UndoToastRowAction
                      label="Archive"
                      icon={<Archive size={15} />}
                      shortcut="e"
                      onClick={() => row.remove("archive")}
                    />
                    <UndoToastRowAction
                      label="Delete"
                      icon={<Trash2 size={15} />}
                      shortcut="#"
                      onClick={() => row.remove("delete")}
                    />
                  </>
                }
              />
            )}
          />
        </div>
        <p className="s-msg-undo-note">
          Archive a few in a row, then undo with the button or ⌘Z. Nothing is sent.
        </p>
      </div>
    </div>
  );
}
