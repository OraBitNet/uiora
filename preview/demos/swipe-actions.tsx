/**
 * SwipeActions 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Archive, MailOpen } from "lucide-react";
import {
  SwipeActions,
  SwipeActionsRow,
} from "../../registry/uiora/swipe-actions/swipe-actions";

const inboxMessages = [
  {
    id: "review",
    subject: "设计评审改到下周二",
    preview: "两处间距需要再对齐，其余部分可以直接进入实现。",
  },
  {
    id: "registry",
    subject: "registry 校验通过",
    preview: "typecheck、lint 与安装冒烟全部通过。",
  },
  {
    id: "motion",
    subject: "动效 token 已合入",
    preview: "duration 与 ease 现在覆盖全部按钮族组件。",
  },
];

export function Inbox() {
  const [messages, setMessages] = React.useState(inboxMessages);

  return (
    <div style={{ width: "100%", maxWidth: 480 }}>
      <SwipeActions label="收件箱">
        {messages.map((message) => (
          <SwipeActionsRow
            key={message.id}
            label={message.subject}
            leading={[
              {
                label: "未读",
                icon: <MailOpen size={18} strokeWidth={1.75} />,
                tone: "accent",
                keepRow: true,
                onSelect: () => {},
              },
            ]}
            trailing={[
              {
                label: "归档",
                icon: <Archive size={18} strokeWidth={1.75} />,
                tone: "danger",
                onSelect: () =>
                  setMessages((all) =>
                    all.filter((item) => item.id !== message.id),
                  ),
              },
            ]}
          >
            <div className="s-swipe-row">
              <span className="s-swipe-title">{message.subject}</span>
              <span className="s-swipe-preview">{message.preview}</span>
            </div>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
    </div>
  );
}
