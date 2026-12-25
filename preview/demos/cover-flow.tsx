/**
 * CoverFlow 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { CoverFlow } from "../../registry/uiora/cover-flow/cover-flow";
import "./cover-flow.demo.css";

const covers = [
  { id: "yosemite", title: "Yosemite Valley loop", subtitle: "California, USA", image: "/media/gallery/cover-yosemite.webp", imagePosition: "50% 50%", meta: "Valley trail" },
  { id: "lake-agnes", title: "Lake Agnes Tea House", subtitle: "Banff, Canada", image: "/media/gallery/cover-lake-agnes.webp", imagePosition: "50% 50%", meta: "Alpine stop" },
  { id: "lago-limides", title: "Lago Limides", subtitle: "Cortina d'Ampezzo, Italy", image: "/media/gallery/cover-lago-limides.webp", imagePosition: "50% 50%", meta: "Alpine lake" },
  { id: "seceda", title: "Seceda ridgeline", subtitle: "Val Gardena, Italy", image: "/media/gallery/cover-seceda.webp", imagePosition: "50% 50%", meta: "Ridge walk" },
  { id: "fjadrargljufur", title: "Fjaðrárgljúfur rim", subtitle: "Iceland", image: "/media/gallery/cover-fjadrargljufur.webp", imagePosition: "50% 50%", meta: "Canyon rim" },
  { id: "cape-nelson", title: "Cape Nelson lighthouse", subtitle: "Victoria, Australia", image: "/media/gallery/cover-cape-nelson.webp", imagePosition: "50% 50%", meta: "Coastal light" },
  { id: "bixby", title: "Bixby Creek Bridge", subtitle: "Big Sur, California", image: "/media/gallery/cover-bixby-creek.webp", imagePosition: "50% 50%", meta: "Pacific coast" },
];

export function EditorialCovers() {
  const [index, setIndex] = useState(2);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const saved = savedIds.includes(covers[index]?.id ?? "");
  return (
    <div className="cf-demo">
      <CoverFlow
        items={covers}
        label="Seven quiet places"
        index={index}
        onIndexChange={setIndex}
        renderCaption={(item) => (
          <span className="cf-demo-caption">
            <span className="cf-demo-caption-title">{item.title}</span>
            <span className="cf-demo-caption-sub">{item.subtitle}</span>
          </span>
        )}
      />
      <div className="cf-demo-details">
        <dl className="cf-demo-stats">
          <div><dt>Round trip</dt><dd>2.6 mi</dd></div>
          <div><dt>Elevation</dt><dd>750 ft</dd></div>
          <div><dt>Best light</dt><dd>Sunset</dd></div>
        </dl>
        <button
          type="button"
          className="cf-demo-save"
          aria-pressed={saved}
          onClick={() => {
            const id = covers[index]?.id;
            if (!id) return;
            setSavedIds((current) =>
              current.includes(id)
                ? current.filter((entry) => entry !== id)
                : [...current, id],
            );
          }}
        >
          <Bookmark size={15} strokeWidth={1.8} aria-hidden="true" />
          {saved ? "Saved" : "Save hike"}
        </button>
      </div>
    </div>
  );
}
