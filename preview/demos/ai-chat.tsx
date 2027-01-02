import type { CSSProperties } from "react";
import { AiChat } from "../../registry/uiora/ai/ai-chat/ai-chat";

const chatStyle = {
  "--chat-height": "820px",
} as CSSProperties;

export function AiChatDemo() {
  return (
    <AiChat
      greeting="What are we working on?"
      placeholder="Ask anything"
      style={chatStyle}
      autoPlay
    />
  );
}
