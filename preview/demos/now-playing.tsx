/**
 * NowPlaying 演示（预览专用，不进 registry files）。
 */
import { NowPlaying, type NowPlayingTrack } from "../../registry/uiora/now-playing/now-playing";
import "./now-playing.demo.css";

const tracks: NowPlayingTrack[] = [
  {
    id: "terracotta",
    title: "Undertow",
    artist: "Quiet rooms",
    duration: 212,
    artwork: "/media/photos/terracotta-waves.jpg",
    artworkAlt: "Terracotta building with flowing shadows",
  },
  {
    id: "carafe",
    title: "Glass carafe",
    artist: "Mira Vale",
    duration: 188,
    artwork: "/media/photos/glass-carafe.jpg",
    artworkAlt: "A glass carafe on a softly lit table",
  },
  {
    id: "dusk",
    title: "Sea at dusk",
    artist: "Field Notes",
    duration: 246,
    artwork: "/media/photos/sea-at-dusk.jpg",
    artworkAlt: "Calm sea beneath a fading evening sky",
  },
];

export function NowPlayingDemo() {
  return (
    <div className="np-demo">
      <NowPlaying
        tracks={tracks}
        defaultExpanded
        label="Now playing: Quiet rooms"
      />
    </div>
  );
}
