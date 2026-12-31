import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  VoiceRecorder,
  voicePeaks,
  type VoiceMessage,
} from "../registry/uiora/voice-recorder/voice-recorder";

const history: VoiceMessage[] = [
  {
    id: "m1",
    duration: 14,
    peaks: voicePeaks(11, 14),
    from: "Megan Brooks",
    meta: "9:38 AM",
  },
];

it("moves from recording to review and sends the take into the thread", async () => {
  const onSend = vi.fn();
  const user = userEvent.setup();
  const { container } = render(
    <VoiceRecorder
      defaultMessages={history}
      label="Voice messages with Megan Brooks"
      onSend={onSend}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Record voice note" }));
  const stop = await screen.findByRole("button", {
    name: /Stop recording at/,
  });
  expect(
    screen.getByRole("button", { name: "Discard voice note" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Recording started.");
  expect(
    screen.getByRole("region", { name: "Voice messages with Megan Brooks" }),
  ).toHaveAttribute("aria-busy", "true");

  await user.click(stop);
  expect(
    await screen.findByRole("button", { name: "Send voice note" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(
    /Recording stopped at \d+:\d{2}\. Ready to review\./,
  );

  await user.click(screen.getByRole("button", { name: "Send voice note" }));
  await waitFor(() => expect(onSend).toHaveBeenCalledOnce());
  expect(onSend.mock.calls[0][0]).toMatchObject({ meta: "Just now" });
  expect(onSend.mock.calls[0][0].duration).toBeGreaterThanOrEqual(0.1);
  expect(
    await screen.findByRole("button", {
      name: /Play voice message from You/,
    }),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(
    /Voice message sent, \d+:\d{2}\./,
  );
  expect(await axe(container)).toHaveNoViolations();
});

it("discards a take with Escape", async () => {
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<VoiceRecorder onCancel={onCancel} label="Voice messages" />);

  await user.click(screen.getByRole("button", { name: "Record voice note" }));
  const stop = await screen.findByRole("button", {
    name: /Stop recording at/,
  });
  fireEvent.keyDown(stop, { key: "Escape" });

  expect(onCancel).toHaveBeenCalledOnce();
  expect(
    await screen.findByRole("button", { name: "Record voice note" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Take discarded.");
});
