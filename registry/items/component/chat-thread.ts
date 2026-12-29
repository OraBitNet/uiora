import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Chat Thread",
  description:
    "Messaging thread with grouped messages, date separators, reactions, read receipts, typing indicator, image and file attachments, a jump-to-latest pill, and a composer that sends on Enter.",
  descriptionZh:
    "聊天线程：消息分组、日期分隔、表情反应、已读回执、正在输入、图片与文件附件、回到最新气泡，composer 按 Enter 发送。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Realtime one-to-one or small-group conversation inside a product. Use `comment-thread` for threaded discussion on an object; use `timeline` for read-only activity.",
  whenToUseZh:
    "产品内的实时单聊或小群聊。对象上的可回复讨论用 comment-thread；只读动态用 timeline。",
} satisfies ComponentDefinition;
