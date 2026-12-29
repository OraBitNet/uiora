import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Now Playing",
  description:
    "A compact music player that grows into a full waveform player in one continuous shell.",
  descriptionZh:
    "紧凑音乐播放器，可在同一连续壳体中展开为带波形、时间与切歌控制的完整播放器。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A music or podcast queue where one current track should expand into seeking and transport controls. Use a recorder for capture and a separate audio library when many tracks need browsing.",
  whenToUseZh:
    "音乐或播客队列需要把当前曲目展开为寻址与播放控制时使用。录音用 recorder；需要大量曲目浏览时使用独立音频库。",
} satisfies ComponentDefinition;
