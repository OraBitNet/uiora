/**
 * InfiniteMoodboard 演示（预览专用，不进 registry files）。
 */
import { InfiniteMoodboard } from "../../registry/uiora/infinite-moodboard/infinite-moodboard";
import "./infinite-moodboard.demo.css";

const photos = [
  { src: "/media/photos/sea-at-dusk.jpg", alt: "Sea at dusk", width: 1200, height: 800 },
  { src: "/media/photos/terracotta-waves.jpg", alt: "Terracotta wall texture", width: 900, height: 1200 },
  { src: "/media/photos/house-red.webp", alt: "Red house against blue sky", width: 900, height: 900 },
  { src: "/media/photos/carafe.webp", alt: "Glass carafe on a table", width: 900, height: 1200 },
  { src: "/media/photos/lamp.webp", alt: "Amber glass lamp", width: 900, height: 1200 },
  { src: "/media/photos/throw.webp", alt: "Folded woven throw", width: 1200, height: 900 },
  { src: "/media/photos/cups.webp", alt: "Pair of ceramic cups", width: 1200, height: 900 },
  { src: "/media/photos/tasting-plate.webp", alt: "Tasting plate", width: 1200, height: 900 },
  { src: "/media/photos/salmon.webp", alt: "Salmon plate", width: 1200, height: 900 },
  { src: "/media/photos/glass-carafe.jpg", alt: "Glass carafe on stone", width: 1200, height: 900 },
];

export function InspirationBoard() {
  return (
    <div className="im-demo">
      <InfiniteMoodboard
        photos={photos}
        label="Interiors and places"
        aspectRatio="16 / 14"
      />
    </div>
  );
}
