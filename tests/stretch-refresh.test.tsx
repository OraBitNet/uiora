import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { StretchRefresh } from "../registry/uiora/stretch-refresh/stretch-refresh";

const items = ["One", "Two"];

function Demo({ onRefresh }: { onRefresh: () => Promise<string | undefined> }) {
  return (
    <StretchRefresh
      title="Activity"
      subtitle="Updated just now"
      items={items}
      getKey={(item) => item}
      renderItem={(item) => <p>{item}</p>}
      onRefresh={onRefresh}
    />
  );
}

it("arms on drag and runs the refresh once when released", async () => {
  let finish: (message: string) => void = () => undefined;
  const refresh = vi.fn(
    () => new Promise<string>((resolve) => {
      finish = resolve;
    }),
  );
  const { container } = render(<Demo onRefresh={refresh} />);
  const viewport = screen.getAllByRole("region").at(-1);
  expect(viewport).toBeDefined();
  if (!viewport) return;

  fireEvent.pointerDown(viewport, {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    clientY: 0,
  });
  fireEvent.pointerMove(viewport, {
    pointerId: 1,
    pointerType: "mouse",
    clientY: 180,
  });
  expect(screen.getByRole("status")).toHaveTextContent("Release to refresh");

  fireEvent.pointerUp(viewport, {
    pointerId: 1,
    pointerType: "mouse",
    clientY: 180,
  });
  expect(refresh).toHaveBeenCalledTimes(1);
  finish("2 new updates");
  await waitFor(() => {
    expect(screen.getByRole("status")).toHaveTextContent("2 new updates");
  });

  const button = screen.getByRole("button", { name: "Refresh" });
  await userEvent.setup().click(button);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(await axe(container)).toHaveNoViolations();
});
