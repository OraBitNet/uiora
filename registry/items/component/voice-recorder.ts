import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Voice Recorder",
  description:
    "A simulated voice-note composer with a live waveform, review and scrub controls, callbacks, and an accessible message thread.",
  descriptionZh:
    "带实时波形、试听与拖动定位、发送和取消回调以及无障碍消息线程的模拟语音便笺组件。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Voice notes in chat threads, comments, support conversations, and field notes where speaking is faster than typing. Use `now-playing` for music or long-form audio and connect `onSend` to real capture and upload before production.",
  whenToUseZh:
    "聊天线程、评论、客服会话和现场记录中，用口述比打字更快的场景使用。音乐或长音频用 now-playing；上线前需要把 onSend 接到真实录音与上传流程。",
} satisfies ComponentDefinition;
