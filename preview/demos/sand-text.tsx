import { useState } from "react";
import { SandText } from "../../registry/uiora/sand-text/sand-text";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./sand-text.demo.css";

const words = ["Dunes", "Hourglass", "Shore"].map((value) => ({ value, label: value }));
export function ShiftingWords() {
  const [word, setWord] = useState("Dunes");
  return (
    <div className="sand-words">
      <div>
        <SandText text={word} />
      </div>
      <SegmentedControl options={words} value={word} label="Word" onValueChange={setWord} />
    </div>
  );
}
