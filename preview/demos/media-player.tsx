"use client";

import { MediaPlayer } from "../../registry/uiora/blocks/media-player/media-player";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        minHeight: "100vh",
        placeItems: "center",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <MediaPlayer />
    </div>
  );
}
