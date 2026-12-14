/**
 * PresenceStack 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Pause, Play, UserMinus, UserPlus, X } from "lucide-react";
import { PresenceStack } from "../../registry/uiora/presence-stack/presence-stack";
import type {
  PresencePerson,
  PresenceStatus,
} from "../../registry/uiora/presence-stack/presence-stack";

function random<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

const presenceRoster = [
  { id: "emma-collins", name: "Emma Collins", src: "/media/people/emma-collins.svg" },
  { id: "marcus-johnson", name: "Marcus Johnson", src: "/media/people/marcus-johnson.svg" },
  { id: "jasmine-brooks", name: "Jasmine Brooks", src: "/media/people/jasmine-brooks.svg" },
  { id: "olivia-bennett", name: "Olivia Bennett", src: "/media/people/olivia-bennett.svg" },
  { id: "sofia-ramirez", name: "Sofia Ramirez", src: "/media/people/sofia-ramirez.svg" },
  { id: "ryan-sullivan", name: "Ryan Sullivan", src: "/media/people/ryan-sullivan.svg" },
  { id: "hannah-walsh", name: "Hannah Walsh", src: "/media/people/hannah-walsh.svg" },
  { id: "chloe-nguyen", name: "Chloe Nguyen", src: "/media/people/chloe-nguyen.svg" },
  { id: "ava-mitchell", name: "Ava Mitchell", src: "/media/people/ava-mitchell.svg" },
  { id: "daniel-kim", name: "Daniel Kim", src: "/media/people/daniel-kim.svg" },
  { id: "jordan-reyes", name: "Jordan Reyes", src: "/media/people/jordan-reyes.svg" },
  { id: "mateo-alvarez", name: "Mateo Alvarez", src: "/media/people/mateo-alvarez.svg" },
  { id: "tyler-hayes", name: "Tyler Hayes", src: "/media/people/tyler-hayes.svg" },
  { id: "andre-williams", name: "Andre Williams", src: "/media/people/andre-williams.svg" },
  { id: "nathan-cole", name: "Nathan Cole", src: "/media/people/nathan-cole.svg" },
  { id: "diane-foster", name: "Diane Foster", src: "/media/people/diane-foster.svg" },
];

const presenceSelf = "jasmine-brooks";
const presencePages = ["Pricing", "Launch checklist", "Timeline", "Press kit", "Budget", "Risks"];

function presencePerson(
  id: string,
  status: PresenceStatus,
  page: string,
): PresencePerson {
  const person = presenceRoster.find((item) => item.id === id);
  if (!person) throw new Error(`Unknown person: ${id}`);
  const detail =
    id === presenceSelf
      ? "Viewing Overview"
      : status === "active"
        ? `Editing ${page}`
        : status === "typing"
          ? `Commenting on ${page}`
          : "Away for a few minutes";
  return { ...person, status, detail };
}

const presenceInitial: PresencePerson[] = [
  presencePerson(presenceSelf, "active", "Overview"),
  presencePerson("emma-collins", "typing", "Pricing"),
  presencePerson("marcus-johnson", "active", "Launch checklist"),
  presencePerson("sofia-ramirez", "idle", "Budget"),
  presencePerson("daniel-kim", "active", "Timeline"),
  presencePerson("chloe-nguyen", "active", "Risks"),
];

export function PresenceRoster() {
  const [people, setPeople] = React.useState(presenceInitial);
  const [following, setFollowing] = React.useState<string | null>(null);
  const [simulate, setSimulate] = React.useState(true);
  const peopleRef = React.useRef(people);

  React.useEffect(() => {
    peopleRef.current = people;
  }, [people]);

  const join = React.useCallback(() => {
    setPeople((current) => {
      const candidates = presenceRoster.filter(
        (person) => !current.some((here) => here.id === person.id),
      );
      if (candidates.length === 0) return current;
      const next = presencePerson(
        random(candidates).id,
        random(["active", "active", "typing"]),
        random(presencePages),
      );
      return [current[0], next, ...current.slice(1)];
    });
  }, []);

  const leave = React.useCallback(() => {
    setPeople((current) => {
      const candidates = current.filter((person) => person.id !== presenceSelf);
      if (candidates.length === 0) return current;
      const target = random(candidates);
      return current.filter((person) => person.id !== target.id);
    });
  }, []);

  const changeStatus = React.useCallback(() => {
    setPeople((current) => {
      const candidates = current.filter((person) => person.id !== presenceSelf);
      if (candidates.length === 0) return current;
      const target = random(candidates);
      const nextStatus = random(
        (["active", "idle", "typing"] as const).filter(
          (status) => status !== (target.status ?? "active"),
        ),
      );
      return current.map((person) =>
        person.id === target.id
          ? presencePerson(person.id, nextStatus, random(presencePages))
          : person,
      );
    });
  }, []);

  React.useEffect(() => {
    if (!simulate) return;
    const timer = window.setInterval(() => {
      const count = peopleRef.current.length;
      const roll = Math.random();
      if (count < 4 || (roll < 0.34 && count < 10)) join();
      else if (roll < 0.6 && count > 3) leave();
      else changeStatus();
    }, 2200);
    return () => window.clearInterval(timer);
  }, [simulate, join, leave, changeStatus]);

  const followed = people.find((person) => person.id === following) ?? null;
  const others = people.length - 1;

  return (
    <div className="s-presence-demo">
      <div className="s-presence-header">
        <div className="s-presence-doc">
          <span className="s-presence-title">Q3 launch plan</span>
          <span className="s-presence-meta">
            {followed ? (
              <>
                Following {followed.name}
                <button
                  type="button"
                  className="s-presence-stop"
                  aria-label={`Stop following ${followed.name}`}
                  onClick={() => setFollowing(null)}
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </>
            ) : others === 0 ? (
              "Only you"
            ) : (
              `You and ${others} ${others === 1 ? "other" : "others"}`
            )}
          </span>
        </div>
        <PresenceStack
          people={people}
          max={4}
          align="end"
          selfId={presenceSelf}
          onPersonSelect={(person) => {
            if (person.id !== presenceSelf) setFollowing(person.id);
          }}
        />
      </div>

      <fieldset className="s-presence-controls" aria-label="Simulate people">
        <button
          type="button"
          className="s-presence-control"
          onClick={join}
          disabled={people.length >= presenceRoster.length}
        >
          <UserPlus size={16} strokeWidth={1.75} aria-hidden="true" />
          Someone joins
        </button>
        <button
          type="button"
          className="s-presence-control"
          onClick={leave}
          disabled={people.length <= 1}
        >
          <UserMinus size={16} strokeWidth={1.75} aria-hidden="true" />
          Someone leaves
        </button>
        <button
          type="button"
          className="s-presence-control"
          onClick={changeStatus}
          disabled={people.length <= 1}
        >
          Change a status
        </button>
        <button
          type="button"
          className="s-presence-control"
          aria-pressed={simulate}
          onClick={() => setSimulate((value) => !value)}
        >
          {simulate ? (
            <Pause size={16} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Play size={16} strokeWidth={1.75} aria-hidden="true" />
          )}
          {simulate ? "Pause" : "Simulate"}
        </button>
      </fieldset>
    </div>
  );
}
