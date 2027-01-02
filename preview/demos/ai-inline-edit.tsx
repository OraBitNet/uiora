import { AiInlineEdit } from "../../registry/uiora/ai/ai-inline-edit/ai-inline-edit";

export function AiInlineEditDemo() {
  return (
    <AiInlineEdit
      defaultDocument={{
        title: "Workspace launch plan",
        paragraphs: [
          "We are currently planning to ship workspace search next week.",
          "Teams have been asking for faster access to recent files, and the current search can miss work saved outside a project.",
          "The rollout happens in three stages. Internal teams and 20 pilot customers get access on Monday. Every workspace follows on the 9th.",
          "Next week we will",
        ],
      }}
      onRequestEdit={async function* () {
        for (const chunk of [
          "We ",
          "will ",
          "ship workspace ",
          "search next week.",
        ]) {
          await new Promise((resolve) => setTimeout(resolve, 80));
          yield chunk;
        }
      }}
      onSuggest={async () =>
        "share a short walkthrough and collect questions from the pilot group."
      }
    />
  );
}
