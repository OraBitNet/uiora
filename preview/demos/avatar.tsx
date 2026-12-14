/**
 * Avatar 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Avatar } from "../../registry/uiora/avatar/avatar";

const avatarPeople = [
  {
    name: "Emma Collins",
    src: "/media/people/emma-collins.svg",
    size: "sm" as const,
    label: "Small",
    status: "online" as const,
  },
  {
    name: "Marcus Johnson",
    src: "/media/people/marcus-johnson.svg",
    size: "md" as const,
    label: "Medium",
    status: "offline" as const,
  },
  {
    name: "Ava Mitchell",
    src: "/media/people/ava-mitchell.svg",
    size: "lg" as const,
    label: "Large",
    status: undefined,
  },
];

export function AvatarSizes() {
  return (
    <div className="s-avatar-showcase">
      {avatarPeople.map((person) => (
        <div className="s-avatar-person" key={person.name}>
          <div className="s-avatar-image">
            <Avatar
              name={person.name}
              src={person.src}
              size={person.size}
              status={person.status}
            />
          </div>
          <strong>{person.name}</strong>
          <span>{person.label}</span>
        </div>
      ))}
    </div>
  );
}
