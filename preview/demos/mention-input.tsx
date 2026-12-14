/**
 * MentionInput 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ArrowUp, AtSign, Hash } from "lucide-react";
import { MentionInput } from "../../registry/uiora/mention-input/mention-input";
import type {
  MentionInputHandle,
  MentionValue,
} from "../../registry/uiora/mention-input/mention-input";

const mentionPeople = [
  { id: "emma", name: "Emma Collins", role: "Design" },
  { id: "jasmine", name: "Jasmine Brooks", role: "Studio" },
  { id: "marcus", name: "Marcus Lee", role: "Engineering" },
];

const mentionChannels = [
  { id: "design", name: "design", members: 18 },
  { id: "studio", name: "studio", members: 6 },
];

export function Composer() {
  const composer = React.useRef<MentionInputHandle>(null);
  const [value, setValue] = React.useState<MentionValue>({
    text: "",
    mentions: [],
  });
  const [status, setStatus] = React.useState("");
  const ready = value.text.trim().length > 0;

  const post = React.useCallback(() => {
    if (!value.text.trim()) return;
    setStatus("Update posted");
    composer.current?.clear();
  }, [value.text]);

  return (
    <div className="s-mention-demo">
      <div className="s-mention-composer">
        <MentionInput
          ref={composer}
          value={value}
          onChange={setValue}
          onSubmit={post}
          submitOnEnter
          people={mentionPeople}
          channels={mentionChannels}
          placeholder="Share an update, @ to mention"
          aria-label="Write an update"
        />
        <div className="s-mention-bar">
          <button
            type="button"
            className="s-mention-tool"
            aria-label="Mention someone"
            onClick={() => composer.current?.openSuggestions("person")}
          >
            <AtSign size={18} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="s-mention-tool"
            aria-label="Add a channel"
            onClick={() => composer.current?.openSuggestions("channel")}
          >
            <Hash size={18} strokeWidth={1.75} />
          </button>
          <p className="s-mention-notify" aria-live="polite">
            <span className="s-mention-notify-text">Enter to post</span>
          </p>
          <button
            type="button"
            className="s-mention-send"
            data-ready={ready || undefined}
            disabled={!ready}
            onClick={post}
          >
            <span>Post</span>
            <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="s-mention-status" role="status">
        <span className="s-mention-status-text">{status}</span>
      </p>
    </div>
  );
}
