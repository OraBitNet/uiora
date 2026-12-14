/**
 * ImageCompare 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { ImageCompare } from "../../registry/uiora/image-compare/image-compare";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const photo = (name: string) => `/media/photos/${name}.jpg`;

export function RawAndGrade() {
  const [orientation, setOrientation] = React.useState<"horizontal" | "vertical">("horizontal");
  const [position, setPosition] = React.useState(50);
  return (
    <figure className="s-media-compare">
      <ImageCompare
        before={<img className="s-media-compare-raw" src={photo("living-room")} alt="Raw capture of the living room" />}
        after={<img src={photo("living-room")} alt="Final grade with warm evening light" />}
        position={position}
        onPositionChange={setPosition}
        orientation={orientation}
        aspectRatio="5 / 3"
      />
      <figcaption className="s-media-compare-bar">
        <div className="s-media-compare-caption">
          <p className="s-media-compare-title">Living room</p>
          <p className="s-media-compare-meta">Raw capture and final grade</p>
        </div>
        <div className="s-media-compare-controls">
          <SegmentedControl
            label="Compare layout"
            value={orientation}
            onValueChange={value => setOrientation(value as "horizontal" | "vertical")}
            options={[
              { value: "horizontal", label: "Side by side" },
              { value: "vertical", label: "Stacked" },
            ]}
          />
          <button type="button" className="s-media-compare-reset" onClick={() => setPosition(50)}>
            <RotateCcw aria-hidden />
            Center
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
