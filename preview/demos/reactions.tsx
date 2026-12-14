/**
 * Reactions 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Heart, PartyPopper, ThumbsUp } from "lucide-react";
import { Reactions } from "../../registry/uiora/reactions/reactions";

const reactionOptions = [
  { id: "helpful", label: "有帮助", icon: ThumbsUp },
  { id: "love", label: "喜欢", icon: Heart },
  { id: "celebrate", label: "庆祝", icon: PartyPopper },
];

const initialReactions = [
  { id: "helpful", count: 4, reacted: false },
  { id: "love", count: 2, reacted: true },
];

export function Counts() {
  const [value, setValue] = React.useState(initialReactions);

  return (
    <Reactions options={reactionOptions} value={value} onValueChange={setValue} />
  );
}
