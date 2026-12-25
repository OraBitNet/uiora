/**
 * BlackHole 演示（预览专用，不进 registry files）。
 */
import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { BlackHole } from "../../registry/uiora/black-hole/black-hole";
import type { BlackHoleHandle } from "../../registry/uiora/black-hole/black-hole";
import "./black-hole.demo.css";

const initial = [
  { id: "1", from: "Emma Collins", subject: "Onboarding copy, second pass", time: "9:41", avatar: "/media/people/emma-collins.webp" },
  { id: "2", from: "Marcus Johnson", subject: "Your weekly usage report", time: "9:12", avatar: "/media/people/marcus-johnson.webp" },
  { id: "3", from: "Jasmine Brooks", subject: "Design review moved to Thursday", time: "8:30", avatar: "/media/people/jasmine-brooks.webp" },
  { id: "4", from: "Olivia Bennett", subject: "Invoice 2381 is ready", time: "Yesterday", avatar: "/media/people/olivia-bennett.webp" },
  { id: "5", from: "Sofia Ramirez", subject: "Quarterly planning notes", time: "Yesterday", avatar: "/media/people/sofia-ramirez.webp" },
];

export function BlackHoleDemo() {
  const hole = useRef<BlackHoleHandle>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<string[]>(["2", "4"]);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ items: typeof initial; ids: string[] } | null>(null);

  async function remove() {
    if (!selected.length || busy) return;
    setBusy(true);
    const targets = selected.map(id => rows.current.get(id)).filter((row): row is HTMLLIElement => Boolean(row));
    await hole.current?.swallow(targets);
    setLast({ items, ids: selected });
    setItems(current => current.filter(item => !selected.includes(item.id)));
    setSelected([]);
    setBusy(false);
  }

  function undo() {
    if (!last) return;
    setItems(last.items);
    const ids = last.ids;
    setLast(null);
    window.setTimeout(() => {
      const targets = ids.map(id => rows.current.get(id)).filter((row): row is HTMLLIElement => Boolean(row));
      void hole.current?.release(targets);
    }, 40);
  }

  return (
    <div className="bh-demo">
      <BlackHole ref={hole}>
        <div className="bh-card">
          <header className="bh-head">
            <span className="bh-title">Inbox</span>
            <div className="bh-actions">
              {selected.length > 0 ? (
                <button type="button" className="bh-delete" onClick={() => void remove()} disabled={busy}>
                  <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                  Delete {selected.length}
                </button>
              ) : null}
            </div>
          </header>
          <ul className="bh-list">
            {items.map(item => {
              const active = selected.includes(item.id);
              return (
                <li key={item.id} ref={node => { if (node) rows.current.set(item.id, node); else rows.current.delete(item.id); }}
                  className="bh-row" data-selected={active || undefined}>
                  <input className="bh-check" type="checkbox" checked={active} aria-label={`Select ${item.subject}`}
                    onChange={() => setSelected(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])} />
                  <img className="bh-avatar" src={item.avatar} alt="" width={30} height={30} />
                  <span className="bh-text">
                    <span className="bh-name">{item.from}</span>
                    <span className="bh-subject">{item.subject}</span>
                  </span>
                  <span className="bh-time">{item.time}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </BlackHole>
      {last ? (
        <div className="bh-toast" role="status" aria-live="polite">
          <span>{last.ids.length} conversation{last.ids.length === 1 ? "" : "s"} deleted</span>
          <button type="button" className="bh-undo" onClick={undo}>Undo</button>
        </div>
      ) : null}
    </div>
  );
}
