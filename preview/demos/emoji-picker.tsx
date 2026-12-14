/**
 * EmojiPicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SendHorizontal, SmilePlus } from "lucide-react";
import * as Popover from "@radix-ui/react-popover";
import { EmojiPicker } from "../../registry/uiora/emoji-picker/emoji-picker";
import type { EmojiSelection } from "../../registry/uiora/emoji-picker/emoji-picker";

const emojiMessages = [
  {
    id: 1,
    author: "Jordan Reyes",
    text: "发布清单都绿了。下午 3 点上线定价页，除非有人反对。",
  },
  {
    id: 2,
    author: "Chloe Nguyen",
    text: "文案定稿，截图也换好了。",
  },
];

export function ChatComposer() {
  const [open, setOpen] = React.useState(false);
  const [message, setMessage] = React.useState("文案定稿，截图也换好了，可以上线。");
  const [messages, setMessages] = React.useState(emojiMessages);
  const fieldRef = React.useRef<HTMLTextAreaElement>(null);
  const listRef = React.useRef<HTMLOListElement>(null);
  const nextId = React.useRef(emojiMessages.length + 1);

  function insertEmoji(
    selection: EmojiSelection,
    event: MouseEvent | KeyboardEvent,
  ) {
    const field = fieldRef.current;
    const start = field?.selectionStart ?? message.length;
    const end = field?.selectionEnd ?? start;
    setMessage((previous) => previous.slice(0, start) + selection.emoji + previous.slice(end));
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + selection.emoji.length, start + selection.emoji.length);
    });
    if (!event.shiftKey) setOpen(false);
  }

  function sendMessage() {
    const text = message.trim();
    if (!text) return;
    const id = nextId.current;
    nextId.current += 1;
    setMessages((previous) => [...previous, { id, author: "你", text }]);
    setMessage("");
    fieldRef.current?.focus();
  }

  // 新消息落在末尾，滚动跟随；尊重系统的减少动态效果设置。
  React.useEffect(() => {
    const list = listRef.current;
    if (!list || messages.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top: list.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [messages.length]);

  return (
    <div className="s-emoji-demo">
      <div className="s-emoji-thread">
        <ol ref={listRef} className="s-emoji-chat" aria-label="产品频道">
          {messages.map((item) => (
            <li key={item.id} className="s-emoji-msg">
              <span className="s-emoji-avatar" aria-hidden="true">
                {item.author.slice(0, 1)}
              </span>
              <div className="s-emoji-body">
                <span className="s-emoji-author">{item.author}</span>
                <p className="s-emoji-text">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <form
          className="s-emoji-composer"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          <label className="s-emoji-sr" htmlFor="emoji-demo-message">
            消息
          </label>
          <textarea
            id="emoji-demo-message"
            ref={fieldRef}
            className="s-emoji-input"
            rows={2}
            placeholder="输入消息"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <div className="s-emoji-toolbar">
            <Popover.Root open={open} onOpenChange={setOpen}>
              <Popover.Trigger asChild>
                <button
                  type="button"
                  className="s-emoji-trigger"
                  data-open={open ? "" : undefined}
                  aria-label="添加表情"
                >
                  <SmilePlus size={16} aria-hidden="true" />
                </button>
              </Popover.Trigger>
              <Popover.Content
                className="s-emoji-pop"
                side="top"
                align="end"
                sideOffset={8}
                collisionPadding={12}
                aria-label="表情选择"
              >
                <EmojiPicker onSelect={insertEmoji} />
              </Popover.Content>
            </Popover.Root>
            <span className="s-emoji-hint">按住 Shift 可连续选择</span>
            <button
              type="submit"
              className="s-emoji-send"
              aria-label="发送消息"
              disabled={message.trim() === ""}
            >
              <SendHorizontal size={16} aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
