import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Media Player",
  description:
    "An audio player with cover art, a three-track playlist, seek, skip, and volume with mute.",
  descriptionZh:
    "带封面、三首曲目列表、进度跳转、上一首/下一首与音量静音控制的音频播放器。",
  contract: "contracts/media-player.contract.json",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A small audio collection such as a podcast, sample pack, or playlist that needs transport, seek, volume, and a visible queue. Use a compact now-playing widget when the queue is secondary; use a recorder when people need to capture audio.",
  whenToUseZh:
    "播客、采样包或播放列表等小型音频集合，需要播放控制、进度、音量与可见队列时使用。队列次要时用紧凑的正在播放组件；需要录制音频时用录音组件。",
} satisfies BlockDefinition;
