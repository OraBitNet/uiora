/**
 * LightboxGallery 演示（预览专用，不进 registry files）。
 */
import { LightboxGallery } from "../../registry/uiora/lightbox-gallery/lightbox-gallery";
import "./lightbox-gallery.demo.css";

const photos = [
  {
    src: "/media/photos/terracotta-waves.jpg",
    alt: "Terracotta wall with flowing shadows",
    title: "Clay and shadow",
    caption: "Morning sun across a folded facade.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/sea-at-dusk.jpg",
    alt: "Calm sea at dusk",
    title: "Last light",
    caption: "The horizon settling into blue.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/lamp.webp",
    alt: "Amber glass table lamp",
    title: "Amber lamp",
    caption: "A warm glow against a blue wall.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/glass-carafe.jpg",
    alt: "Glass carafe on a stone table",
    title: "After lunch",
    caption: "Glass, stone and afternoon light.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/throw.webp",
    alt: "Folded woven throw",
    title: "Woven throw",
    caption: "Ochre threads folded in soft layers.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/carafe.webp",
    alt: "Clear glass carafe",
    title: "Still water",
    caption: "A clear silhouette beside the window.",
    width: 1200,
    height: 1200,
  },
  {
    src: "/media/photos/cups.webp",
    alt: "Pair of ceramic cups",
    title: "Two cups",
    caption: "A quiet table before the guests arrive.",
    width: 1200,
    height: 1200,
  },
];

export function CoastalGallery() {
  return (
    <div className="lg-demo">
      <LightboxGallery images={photos} label="Coastal field notes" minColumnWidth={142} gap={8} />
    </div>
  );
}
