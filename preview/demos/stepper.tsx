/**
 * Stepper 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { Input } from "../../registry/uiora/input/input";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { Stepper } from "../../registry/uiora/stepper/stepper";
import type { StepperOrientation } from "../../registry/uiora/stepper/stepper";

const setupSteps = [
  { id: "profile", label: "Profile", description: "Your name and photo" },
  { id: "workspace", label: "Workspace", description: "Name and web address" },
  { id: "team", label: "Team", description: "Invite collaborators" },
  { id: "review", label: "Review", description: "Confirm and finish" },
];

const setupPeople = [
  { id: "marcus", name: "Marcus Johnson", first: "Marcus", photo: "/avatars/nathan.svg" },
  { id: "ava", name: "Ava Mitchell", first: "Ava", photo: "/avatars/chloe.svg" },
  { id: "sofia", name: "Sofia Ramirez", first: "Sofia", photo: "/avatars/jasmine.svg" },
  { id: "jasmine", name: "Jasmine Brooks", first: "Jasmine", photo: "/avatars/jordan.svg" },
];

export function WorkspaceSetup() {
  const [orientation, setOrientation] = React.useState<StepperOrientation>("horizontal");
  const [narrow, setNarrow] = React.useState(false);
  const [current, setCurrent] = React.useState(1);
  const [name, setName] = React.useState("Emma Collins");
  const [workspace, setWorkspace] = React.useState("");
  const [invited, setInvited] = React.useState<string[]>(["marcus", "ava"]);
  const [errors, setErrors] = React.useState<Record<string, string | undefined>>({});

  const card = React.useRef<HTMLElement>(null);
  const nameInput = React.useRef<HTMLInputElement>(null);
  const workspaceInput = React.useRef<HTMLInputElement>(null);
  const continueButton = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const node = card.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width <= 544));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const done = current >= setupSteps.length;
  const slug = workspace
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const owner = name.trim() || "Emma Collins";
  const workspaceName = workspace.trim() || "Your workspace";
  const guests = setupPeople.filter((person) => invited.includes(person.id));
  const guestNames =
    guests.length < 2
      ? guests.map((person) => person.first).join("")
      : `${guests
          .slice(0, -1)
          .map((person) => person.first)
          .join(", ")} and ${guests[guests.length - 1].first}`;
  const steps = setupSteps.map((step) => ({ ...step, error: errors[step.id] }));

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (done) {
      setName("Emma Collins");
      setWorkspace("");
      setInvited(["marcus", "ava"]);
      setErrors({});
      setCurrent(0);
      return;
    }
    const id = setupSteps[current].id;
    const error =
      id === "profile" && !name.trim()
        ? "Add your name"
        : id === "workspace" && !workspace.trim()
          ? "Add a workspace name"
          : id === "workspace" && slug.length < 3
            ? "Use 3 or more letters"
            : undefined;
    setErrors((previous) => ({ ...previous, [id]: error }));
    if (error) {
      if (id === "profile") nameInput.current?.focus();
      if (id === "workspace") workspaceInput.current?.focus();
      return;
    }
    setCurrent(current + 1);
  };

  return (
    <div className="s-progress-canvas">
      <section ref={card} className="s-progress-stepper-card">
        <header className="s-progress-stepper-header">
          <h3 className="s-progress-stepper-title">Set up your workspace</h3>
          <SegmentedControl
            label="Orientation"
            options={[
              { value: "horizontal", label: "Horizontal" },
              { value: "vertical", label: "Vertical" },
            ]}
            value={orientation}
            onValueChange={(value) => setOrientation(value as StepperOrientation)}
          />
        </header>
        <div
          className="s-progress-stepper-body"
          data-orientation={orientation}
          data-narrow={narrow || undefined}
        >
          <Stepper
            steps={steps}
            current={current}
            orientation={orientation}
            compact={orientation === "vertical" && narrow}
            label="Workspace setup"
            onStepSelect={setCurrent}
          />
          <form className="s-progress-panel" onSubmit={submit} noValidate>
            <div className="s-progress-stage">
              {done ? (
                <div className="s-progress-pane" key="done">
                  <div className="s-progress-done">
                    <h4 className="s-progress-done-title">
                      <Check className="s-progress-done-icon" size={18} strokeWidth={2.25} aria-hidden="true" />
                      {workspaceName} is ready
                    </h4>
                    <p className="s-progress-done-copy">
                      {guests.length
                        ? `Invites are queued for ${guestNames}.`
                        : "You can invite your team at any time."}
                    </p>
                  </div>
                </div>
              ) : current === 0 ? (
                <div className="s-progress-pane" key="profile">
                  <div className="s-progress-profile">
                    <img className="s-progress-photo" src="/avatars/chloe.svg" alt="" />
                    <div className="s-progress-grow">
                      <Input
                        ref={nameInput}
                        label="Full name"
                        placeholder="Emma Collins"
                        autoComplete="name"
                        value={name}
                        error={errors.profile}
                        onChange={(event) => {
                          setName(event.target.value);
                          setErrors((previous) => ({ ...previous, profile: undefined }));
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : current === 1 ? (
                <div className="s-progress-pane" key="workspace">
                  <Input
                    ref={workspaceInput}
                    label="Workspace name"
                    placeholder="Northwind Studio"
                    autoComplete="organization"
                    value={workspace}
                    error={errors.workspace}
                    onChange={(event) => {
                      setWorkspace(event.target.value);
                      setErrors((previous) => ({ ...previous, workspace: undefined }));
                    }}
                  />
                  <p className="s-progress-url">
                    <span className="s-progress-url-base">northwind.studio/</span>
                    {slug || "your-workspace"}
                  </p>
                </div>
              ) : current === 2 ? (
                <div className="s-progress-pane" key="team">
                  <p className="s-progress-field-label">Invite teammates</p>
                  <div className="s-progress-people">
                    {setupPeople.map((person) => {
                      const selected = invited.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          className="s-progress-person"
                          aria-pressed={selected}
                          onClick={() =>
                            setInvited((previous) =>
                              previous.includes(person.id)
                                ? previous.filter((id) => id !== person.id)
                                : setupPeople
                                    .map((item) => item.id)
                                    .filter((id) => id === person.id || previous.includes(id)),
                            )
                          }
                        >
                          <span className="s-progress-person-photo">
                            <img className="s-avatar" src={person.photo} alt="" />
                            {selected ? (
                              <span className="s-progress-badge" aria-hidden="true">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            ) : null}
                          </span>
                          <span className="s-progress-person-name">{person.first}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="s-progress-hint">
                    <span className="s-progress-hint-count">
                      {guests.length} of {setupPeople.length} selected
                    </span>
                  </p>
                  <p className="s-progress-sr-only" aria-live="polite">
                    {guests.length} of {setupPeople.length} selected.
                  </p>
                </div>
              ) : (
                <div className="s-progress-pane" key="review">
                  <dl className="s-progress-summary">
                    <div>
                      <dt>Owner</dt>
                      <dd>{owner}</dd>
                    </div>
                    <div>
                      <dt>Workspace</dt>
                      <dd>{workspaceName}</dd>
                    </div>
                    <div>
                      <dt>Address</dt>
                      <dd>
                        northwind.studio/{slug || "your-workspace"}
                      </dd>
                    </div>
                    <div>
                      <dt>Invites</dt>
                      <dd>
                        {guests.length ? (
                          <span className="s-progress-guests">
                            <span className="s-progress-guest-stack">
                              {guests.map((person) => (
                                <img
                                  key={person.id}
                                  className="s-progress-guest"
                                  src={person.photo}
                                  alt=""
                                />
                              ))}
                            </span>
                            <span className="s-progress-guest-names">{guestNames}</span>
                          </span>
                        ) : (
                          "No invites yet"
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
            <div className="s-progress-stepper-actions">
              <Button
                variant="secondary"
                type="button"
                disabled={current === 0}
                onClick={() => {
                  if (current <= 1) continueButton.current?.focus();
                  setCurrent(Math.max(0, current - 1));
                }}
              >
                Back
              </Button>
              <Button ref={continueButton} type="submit">
                {done ? "Start over" : current === setupSteps.length - 1 ? "Finish setup" : "Continue"}
              </Button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
