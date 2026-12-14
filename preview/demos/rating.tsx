/**
 * Rating 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "../../registry/uiora/button/button";
import { Rating } from "../../registry/uiora/rating/rating";
import { Textarea } from "../../registry/uiora/textarea/textarea";

type RatingView = "thanks" | "note" | "sent" | null;

export function Handoff() {
  const reduced = useReducedMotion();
  const [score, setScore] = React.useState(0);
  const [noteMode, setNoteMode] = React.useState<
    "auto" | "skipped" | "note" | "edit" | "sent"
  >("auto");
  const [note, setNote] = React.useState("");
  const [tone, setTone] = React.useState<"low" | "high" | null>(null);
  const [height, setHeight] = React.useState(0);
  const bodyRef = React.useRef<HTMLDivElement>(null);

  const view: RatingView =
    tone === null
      ? null
      : noteMode === "sent" || noteMode === "note"
        ? noteMode
        : noteMode === "skipped"
          ? "thanks"
          : tone === "low" || note.trim()
            ? "note"
            : "thanks";

  React.useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize?.[0]?.blockSize ?? body.offsetHeight);
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (view !== "note") return;
    const field = bodyRef.current?.querySelector("textarea");
    field?.focus();
  }, [view]);

  const rate = (next: number) => {
    setScore(next);
    if (next === 0) {
      setNoteMode("auto");
      setNote("");
      setTone(null);
      return;
    }
    window.setTimeout(() => setTone(next <= 3 ? "low" : "high"), 240);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (note.trim()) setNoteMode("sent");
  };

  return (
    <div className="s-rating-demo">
      <div className="s-rating-card">
        <div className="s-rating-from">
          <span aria-hidden="true" className="s-rating-avatar">
            <img
              src="/media/people/emma-collins.svg"
              alt=""
              width={40}
              height={40}
            />
          </span>
          <span>
            <strong>Emma Collins</strong> handed off the checkout specs
          </span>
        </div>
        <Rating label="How was the handoff?" value={score} onChange={rate} />
        <motion.div
          className="s-rating-follow"
          initial={false}
          animate={{ height }}
          transition={
            reduced
              ? { duration: 0 }
              : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <div ref={bodyRef} className="s-rating-body">
            <AnimatePresence mode="wait" initial={false}>
              {view === "thanks" && (
                <motion.div
                  key="thanks"
                  className="s-rating-view"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                >
                  <div className="s-rating-line">
                    <p>Thanks, Emma will see your rating</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNoteMode("note")}
                    >
                      Add a note
                    </Button>
                  </div>
                </motion.div>
              )}
              {view === "note" && (
                <motion.form
                  key="note"
                  className="s-rating-view s-rating-note"
                  onSubmit={submit}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                >
                  <Textarea
                    label={
                      noteMode === "auto"
                        ? "What would have made it smoother?"
                        : "Anything Emma should know?"
                    }
                    placeholder="A sentence is plenty."
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                  <div className="s-rating-actions">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setNoteMode("skipped")}
                    >
                      Not now
                    </Button>
                    <Button type="submit" size="sm" disabled={!note.trim()}>
                      Send note
                    </Button>
                  </div>
                </motion.form>
              )}
              {view === "sent" && (
                <motion.div
                  key="sent"
                  className="s-rating-view"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                >
                  <div className="s-rating-line">
                    <p role="status">
                      <strong>Note sent to Emma</strong>
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNoteMode("edit")}
                    >
                      Edit note
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}