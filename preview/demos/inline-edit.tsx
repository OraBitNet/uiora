/**
 * InlineEdit 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { InlineEdit } from "../../registry/uiora/inline-edit/inline-edit";
import { Switch } from "../../registry/uiora/switch/switch";

const inlineActivity = "Last edited by Emma Collins on Mon 15 Sep";

export function ProjectSettings() {
  const [name, setName] = React.useState("Atlas web app");
  const [description, setDescription] = React.useState(
    "Offline-first field notes for the Atlas survey team. Drafts sync the moment a connection returns.",
  );
  const [failNext, setFailNext] = React.useState(false);
  const [activity, setActivity] = React.useState(inlineActivity);

  async function save(next: string, apply: (value: string) => void) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (failNext) {
      setFailNext(false);
      throw new Error("Could not save");
    }
    apply(next);
    setActivity("Last edited by Emma Collins just now");
  }

  return (
    <section className="s-inline-panel" aria-label="Project settings">
      <div className="s-inline-field">
        <span className="s-inline-label" aria-hidden="true">
          Project name
        </span>
        <InlineEdit
          as="h3"
          label="Project name"
          value={name}
          validate={(next) => (next.trim() ? null : "Project name is required")}
          onSave={(next) => save(next, setName)}
        />
      </div>
      <div className="s-inline-field">
        <span className="s-inline-label" aria-hidden="true">
          Description
        </span>
        <InlineEdit
          as="p"
          variant="body"
          multiline
          label="Description"
          value={description}
          onSave={(next) => save(next, setDescription)}
        />
      </div>
      <footer className="s-inline-footer">
        <Switch label="Fail the next save" checked={failNext} onCheckedChange={setFailNext} />
        <p className="s-inline-activity">
          <span className="s-inline-rise">
            <span className="s-inline-rise-line">{activity}</span>
          </span>
        </p>
      </footer>
    </section>
  );
}
