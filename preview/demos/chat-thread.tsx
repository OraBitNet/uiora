/**
 * ChatThread 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { WifiOff } from "lucide-react";
import { Avatar } from "../../registry/uiora/avatar/avatar";
import { ChatThread } from "../../registry/uiora/chat-thread/chat-thread";
import type { ChatDraft, ChatMessage, ChatParticipant } from "../../registry/uiora/chat-thread/chat-thread";

const photo = (name: string) => `/media/photos/${name}.jpg`;
const face = (name: string) => `/media/people/${name}.svg`;

const participants: ChatParticipant[] = [
  { id: "chloe", name: "Chloe Nguyen", avatar: face("chloe-nguyen") },
  { id: "daniel", name: "Daniel Kim", avatar: face("daniel-kim") },
  { id: "alex", name: "Alex Rivera" },
];

const chatMessages: ChatMessage[] = [
  {
    id: "m1",
    authorId: "chloe",
    createdAt: "2026-09-21T09:12:00",
    attachments: [
      {
        id: "a1",
        name: "sea-at-dusk.jpg",
        kind: "image",
        url: photo("sea-at-dusk"),
        width: 720,
        height: 480,
        alt: "Calm sea at dusk under a heavy sky",
      },
    ],
  },
  {
    id: "m2",
    authorId: "chloe",
    createdAt: "2026-09-21T09:12:40",
    text: "The view from our offsite, since it's finally a calm day.",
    reactions: [{ emoji: "❤️", count: 1 }],
  },
  {
    id: "m3",
    authorId: "alex",
    createdAt: "2026-09-21T09:34:00",
    text: "So glad it worked. I'll close this out, reply here anytime.",
    status: "read",
  },
];

const autoReplies = [
  "Perfect, thank you. Should I expect the same for scheduled exports?",
  "Got it — I'll start the export and drop the link here once it's done.",
];

export function TeamConversation() {
  const [offline, setOffline] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>(chatMessages);
  const [typing, setTyping] = React.useState<string[]>([]);
  const [readBy, setReadBy] = React.useState<Record<string, string>>({ daniel: "m3" });
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const urls = React.useRef<string[]>([]);
  const sent = React.useRef(0);
  const replied = React.useRef(0);

  React.useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    urls.current.forEach(url => {
      URL.revokeObjectURL(url);
    });
  }, []);

  const update = (id: string, changes: Partial<ChatMessage>) =>
    setMessages(current => current.map(message => (message.id === id ? { ...message, ...changes } : message)));

  /** 受控模式下表情由演示维护：首次点选加一，再点同一表情即取消。 */
  const react = (messageId: string, emoji: string) => {
    setMessages(current =>
      current.map(message => {
        if (message.id !== messageId) return message;
        const list = [...(message.reactions ?? [])];
        const at = list.findIndex(entry => entry.emoji === emoji);
        const found = list[at];
        if (!found) list.push({ emoji, count: 1, mine: true });
        else if (found.mine) list[at] = { ...found, count: found.count - 1, mine: false };
        else list[at] = { ...found, count: found.count + 1, mine: true };
        return { ...message, reactions: list.filter(entry => entry.count > 0) };
      }),
    );
  };

  /** 按真实对话的节奏推进：先送达，再被 Chloe 读过，最后她回复。 */
  const send = (draft: ChatDraft) => {
    const id = `local-${++sent.current}`;
    const attachments = draft.files.map((file, index) => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return {
        id: `${id}-${index}`,
        name: file.name,
        size: file.size,
        kind: file.type.startsWith("image/") ? ("image" as const) : ("file" as const),
        url,
      };
    });
    setMessages(current => [...current, { id, authorId: "alex", text: draft.text || undefined, attachments, createdAt: new Date(), status: "sending" }]);
    timers.current.push(
      setTimeout(() => update(id, { status: "delivered" }), 700),
      setTimeout(() => {
        setReadBy(current => ({ ...current, chloe: id }));
        setTyping(["chloe"]);
      }, 1600),
      setTimeout(() => {
        setTyping([]);
        replied.current += 1;
        const text = autoReplies[(replied.current - 1) % autoReplies.length]!;
        setMessages(current => [...current, { id: `reply-${replied.current}`, authorId: "chloe", text, createdAt: new Date() }]);
      }, 2800),
    );
  };

  return (
    <div className="s-activity-chat">
      <div className="s-activity-chat-card">
        <div className="s-activity-chat-head">
          <div className="s-activity-chat-faces">
            <Avatar name="Chloe Nguyen" src={face("chloe-nguyen")} size="sm" />
            <Avatar name="Daniel Kim" src={face("daniel-kim")} size="sm" />
          </div>
          <div className="s-activity-chat-heading">
            <h2 className="s-activity-chat-title">CSV export limit</h2>
            <p className="s-activity-chat-subtitle">Chloe Nguyen, Daniel Kim</p>
          </div>
          <button
            type="button"
            className="s-activity-chat-toggle"
            data-offline={offline}
            aria-pressed={offline}
            onClick={() => setOffline(value => !value)}
          >
            <WifiOff aria-hidden />
            <span className="s-activity-chat-toggle-labels">
              <span className="s-activity-chat-go-offline">Go offline</span>
              <span className="s-activity-chat-offline">Offline</span>
            </span>
          </button>
        </div>
        <div className="s-activity-chat-thread">
          <ChatThread
            label="Conversation"
            participants={participants}
            currentUserId="alex"
            messages={messages}
            readBy={readBy}
            typing={typing}
            onSend={send}
            onReact={react}
            placeholder="Reply to Chloe"
          />
        </div>
      </div>
    </div>
  );
}
