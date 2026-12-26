/**
 * FolderStack 演示（预览专用，不进 registry files）。
 */
import { FolderStack } from "../../registry/uiora/folder-stack/folder-stack";
import "./folder-stack.demo.css";

const files = [
  { id: "lamp", src: "/media/photos/lamp.webp", alt: "Amber glass table lamp", title: "lamp.webp" },
  { id: "throw", src: "/media/photos/throw.webp", alt: "Folded woven throw", title: "throw.webp" },
  { id: "carafe", src: "/media/photos/carafe.webp", alt: "Clear glass carafe", title: "carafe.webp" },
  { id: "cups", src: "/media/photos/cups.webp", alt: "Pair of ceramic cups", title: "cups.webp" },
  { id: "glass", src: "/media/photos/glass-carafe.jpg", alt: "Glass carafe on a stone table", title: "glass-carafe.jpg" },
  { id: "terracotta", src: "/media/photos/terracotta-waves.jpg", alt: "Terracotta wall texture", title: "terracotta-waves.jpg" },
  { id: "house", src: "/media/photos/house-red.webp", alt: "Red house against the sky", title: "house-red.webp" },
];

export function MoodboardFolder() {
  return (
    <div className="fs-demo">
      <FolderStack items={files} label="Moodboard" openOnHover maxVisible={5} />
    </div>
  );
}
