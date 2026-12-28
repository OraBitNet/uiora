/**
 * LinkUnfurl 演示（预览专用，不进 registry files）。
 */
import type { LinkUnfurlPreview } from "../../registry/uiora/link-unfurl/link-unfurl";
import { LinkUnfurl } from "../../registry/uiora/link-unfurl/link-unfurl";
import "./link-unfurl.demo.css";

const samples: LinkUnfurlPreview[] = [
  {
    url: "https://fieldnotes.example/harbor-house",
    site: "Field notes",
    title: "A quiet house by the harbor",
    description: "A short field study of light, stone and the changing tide.",
    image: "/media/photos/glass-carafe.jpg",
    favicon: "/preview/media/icons/field-notes.svg",
  },
  {
    url: "https://studio.example/table-guide",
    site: "Studio journal",
    title: "The table guide for autumn",
    description: "Materials, makers and small details worth keeping close.",
    image: "/media/photos/sea-at-dusk.jpg",
    favicon: "/preview/media/icons/studio-journal.svg",
  },
];

export function LisbonMessage() {
  return (
    <div className="lu-demo">
      <LinkUnfurl
        samples={samples}
        defaultValue="Found a place for the offsite, take a look"
        label="Message #lisbon-offsite"
        placeholder="Message #lisbon-offsite"
        speed={1.1}
      />
    </div>
  );
}
