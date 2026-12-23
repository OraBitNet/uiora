"use client";

import { MediaPlayer } from "../../registry/uiora/blocks/media-player/media-player";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        padding: "var(--preview-padding, 24px)",
        boxSizing: "border-box",
      }}
    >
      <MediaPlayer />
    </div>
  );
}
