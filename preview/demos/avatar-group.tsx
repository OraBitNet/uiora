/**
 * AvatarGroup 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { UserMinus, UserPlus } from "lucide-react";
import { AvatarGroup } from "../../registry/uiora/avatar-group/avatar-group";
import { Button } from "../../registry/uiora/button/button";

const team = [
  { name: "Emma Collins", src: "/media/people/emma-collins.svg", status: "online" as const },
  { name: "Marcus Johnson", src: "/media/people/marcus-johnson.svg", status: "online" as const },
  { name: "Ava Mitchell", src: "/media/people/ava-mitchell.svg", status: "offline" as const },
  { name: "Ari Singh" },
  { name: "Noah Williams" },
  { name: "Sofia Ramirez", src: "/media/people/sofia-ramirez.svg", status: "online" as const },
  { name: "Jasmine Brooks", src: "/media/people/jasmine-brooks.svg" },
];

export function TeamAvatarGroup() {
  const [count, setCount] = React.useState(5);
  const removeRef = React.useRef<HTMLButtonElement>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);

  const step = (delta: number) => {
    const next = Math.min(team.length, Math.max(1, count + delta));
    setCount(next);
    if (next === 1) removeRef.current?.focus();
    if (next === team.length) addRef.current?.focus();
  };

  return (
    <div className="s-avatar-group-demo">
      <AvatarGroup members={team.slice(0, count)} label="Project team" max={4} />
      <div className="s-demo-icon-controls">
        <Button
          ref={removeRef}
          variant="secondary"
          size="sm"
          aria-label="Remove a person from the team"
          disabled={count <= 1}
          onClick={() => step(-1)}
        >
          <UserMinus size={16} strokeWidth={1.75} />
        </Button>
        <Button
          ref={addRef}
          variant="secondary"
          size="sm"
          aria-label="Add a person to the team"
          disabled={count >= team.length}
          onClick={() => step(1)}
        >
          <UserPlus size={16} strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}
