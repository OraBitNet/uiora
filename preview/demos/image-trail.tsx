/**
 * ImageTrail 演示（预览专用，不进 registry files）。
 */
import { ImageTrail } from "../../registry/uiora/image-trail/image-trail";
import "./image-trail.demo.css";

const photos = [
  { src: "/media/photos/sea-at-dusk.jpg", alt: "Sea at dusk" },
  { src: "/media/photos/terracotta-waves.jpg", alt: "Terracotta wall" },
  { src: "/media/photos/house-red.webp", alt: "Red house" },
  { src: "/media/photos/carafe.webp", alt: "Glass carafe" },
  { src: "/media/photos/lamp.webp", alt: "Amber lamp" },
  { src: "/media/photos/throw.webp", alt: "Woven throw" },
  { src: "/media/photos/cups.webp", alt: "Ceramic cups" },
  { src: "/media/photos/tasting-plate.webp", alt: "Tasting plate" },
  { src: "/media/photos/salmon.webp", alt: "Salmon plate" },
  { src: "/media/photos/glass-carafe.jpg", alt: "Glass carafe on stone" },
];

export function PortfolioTrail() {
  return (
    <ImageTrail images={photos} className="it-demo" size={180} spacing={92} lifetime={760}>
      <div className="it-demo-copy">
        <p className="it-demo-kicker">Selected work</p>
        <h2 className="it-demo-title">A studio in motion</h2>
        <p className="it-demo-hint">Drag to reveal photos</p>
      </div>
    </ImageTrail>
  );
}
