import {
  AiComposer,
  type ComposerMessage,
} from "../../registry/uiora/ai/ai-composer/ai-composer";

const checklistReply = [
  "Tighten the launch checklist around three decisions: ",
  "the owner of each open risk, the evidence needed to close it, ",
  "and the rollback trigger. Anything that does not change one of those decisions can wait until after launch.",
];
const draftReply = [
  "Hi team, here is the launch plan in one view. ",
  "Owners and dates are set, with the remaining risks called out separately. ",
  "Please review the open items before the next checkpoint and flag anything that could change the launch decision.",
];
const checkoutReply = [
  "Start with the checkout retry path. ",
  "Reuse the original idempotency key on every retry ",
  "so a timeout cannot create a second charge. ",
  "Then add a focused test for the timeout and retry sequence, ",
  "and confirm the first response is replayed instead of charging twice.",
];

async function* reply(message: ComposerMessage) {
  const prompt = message.text.toLocaleLowerCase();
  const chunks =
    prompt.includes("draft") || prompt.includes("reply")
      ? draftReply
      : prompt.includes("launch") || prompt.includes("checklist")
        ? checklistReply
        : checkoutReply;
  for (const chunk of chunks) {
    await new Promise<void>((resolve) => setTimeout(resolve, 260));
    yield chunk;
  }
}

export function AiComposerDemo() {
  return (
    <AiComposer
      greeting="How can I help?"
      placeholder="Ask anything, / commands, @ context"
      onSend={reply}
    />
  );
}
