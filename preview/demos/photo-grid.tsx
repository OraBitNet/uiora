import { PhotoGrid, type GridPhoto } from "../../registry/uiora/photo-grid/photo-grid";
import "./photo-grid.demo.css";

const titles = [
  "Palm Canyon Drive",
  "Poolside",
  "Orange facade",
  "Breeze block wall",
  "Pink motel",
  "Vintage convertible",
  "Yellow door",
  "Tall palms",
  "Sunset over the valley",
  "House in the rocks",
  "Joshua trees at dawn",
  "Granite boulders",
  "Mountain ridge",
  "Two Joshua trees",
  "Keys View at sunset",
  "Blue hour",
];
const times = [
  "8:14 AM",
  "10:25 AM",
  "11:06 AM",
  "11:20 AM",
  "1:14 PM",
  "2:36 PM",
  "3:08 PM",
  "4:43 PM",
  "6:12 PM",
  "6:40 PM",
  "6:27 AM",
  "10:11 AM",
  "1:24 PM",
  "4:12 PM",
  "6:09 PM",
  "7:23 PM",
];
const photos: GridPhoto[] = titles.map((title, i) => ({
  id: String(i + 1),
  src: `/media/desert/${i + 1}.webp`,
  alt: title,
  title,
  width: 307,
  height: 307,
  detail: (i < 10 ? "Fri, Oct 9 · " : "Sat, Oct 10 · ") + times[i],
}));

export function DesertWeekend() {
  return (
    <div className="desert-album">
      <PhotoGrid photos={photos} title="Desert weekend" defaultFavorites={["3", "15"]} />
    </div>
  );
}
