import { useState } from "react";
import { Bell, ChevronRight, Mail, RotateCcw, Settings } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import {
  Sheet,
  SheetStack,
  SheetTrigger,
  type SheetStackProps,
} from "../../registry/uiora/sheet-stack/sheet-stack";
import { Switch } from "../../registry/uiora/switch/switch";
import "./sheet-stack.demo.css";

const names = ["Iris", "Mint", "Peony", "Lilac", "Ocean", "Dawn"];
const portraits = [
  "emma-collins",
  "marcus-johnson",
  "jasmine-brooks",
  "olivia-bennett",
  "sofia-ramirez",
  "daniel-kim",
];
const initial = { name: "Emma Collins", role: "Product designer", image: 0 };
const modes = [
  { value: "auto", label: "Auto" },
  { value: "sheet", label: "Sheets" },
  { value: "dialog", label: "Dialogs" },
];
function Portrait({ image }: { image: number }) {
  return image < 0 ? (
    <span className="profile-initials">EC</span>
  ) : (
    <img src={`/media/people/${portraits[image]}.webp`} alt="" />
  );
}
export function ProfileSettings() {
  const [mode, setMode] = useState<SheetStackProps["mode"]>("auto");
  const [stack, setStack] = useState<string[]>([]);
  const [person, save] = useState(initial);
  const [draft, edit] = useState(initial);
  const [image, choose] = useState(0);
  const [mentions, setMentions] = useState(true);
  const [weekly, setWeekly] = useState(false);
  const changed = draft.name !== person.name || draft.role !== person.role || draft.image !== person.image;
  function reset() {
    setStack([]);
    setMode("auto");
    save(initial);
    edit(initial);
    choose(0);
    setMentions(true);
    setWeekly(false);
  }
  return (
    <div className="profile-demo">
      <div className="profile-stage">
        <SheetStack contained stack={stack} onStackChange={setStack} mode={mode}>
          <div className="profile-cover">
            <Portrait image={person.image} />
            <div>
              {person.name}
              <small>{person.role}</small>
            </div>
            <Button asChild>
              <SheetTrigger sheet="settings">
                <Settings size={15} />
                Settings
              </SheetTrigger>
            </Button>
          </div>
          <Sheet id="settings" title="Settings">
            <SheetTrigger className="profile-row" sheet="profile" onClick={() => edit(person)}>
              <Portrait image={person.image} />
              <span>
                {person.name}
                <small>{person.role}</small>
              </span>
              <ChevronRight size={15} />
            </SheetTrigger>
            <div className="profile-preferences">
              <div>
                <Bell size={16} />
                <span>Mentions</span>
                <Switch aria-label="Mentions" checked={mentions} onCheckedChange={setMentions} />
              </div>
              <div>
                <Mail size={16} />
                <span>Weekly summary</span>
                <Switch aria-label="Weekly summary" checked={weekly} onCheckedChange={setWeekly} />
              </div>
            </div>
          </Sheet>
          <Sheet
            id="profile"
            title="Edit profile"
            backLabel="Profile"
            footer={
              <Button
                className="profile-primary"
                disabled={!changed || !draft.name.trim()}
                onClick={() => {
                  save(draft);
                  setStack(["settings"]);
                }}
              >
                Save changes
              </Button>
            }
          >
            <div className="profile-fields">
              <SheetTrigger sheet="photo" onClick={() => choose(draft.image)}>
                <Portrait image={draft.image} />
                Change photo
              </SheetTrigger>
              <label>
                Name
                <input value={draft.name} onChange={(e) => edit({ ...draft, name: e.target.value })} />
              </label>
              <label>
                Role
                <input value={draft.role} onChange={(e) => edit({ ...draft, role: e.target.value })} />
              </label>
            </div>
          </Sheet>
          <Sheet
            id="photo"
            title="Change photo"
            footer={
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    edit({ ...draft, image: -1 });
                    setStack(["settings", "profile"]);
                  }}
                >
                  Remove
                </Button>
                <Button
                  className="profile-primary"
                  onClick={() => {
                    edit({ ...draft, image });
                    setStack(["settings", "profile"]);
                  }}
                >
                  Apply
                </Button>
              </>
            }
          >
            <div className="profile-photos">
              {portraits.map((name, i) => (
                <button
                  type="button"
                  key={name}
                  aria-label={names[i]}
                  aria-pressed={i === image}
                  onClick={() => choose(i)}
                >
                  <Portrait image={i} />
                </button>
              ))}
            </div>
          </Sheet>
        </SheetStack>
      </div>
      <footer>
        <SegmentedControl
          options={modes}
          label="Presentation"
          value={mode ?? "auto"}
          onValueChange={(v) => setMode(v as SheetStackProps["mode"])}
        />
        <Button variant="ghost" size="sm" aria-label="Reset" onClick={reset}>
          <RotateCcw size={15} />
        </Button>
      </footer>
    </div>
  );
}
