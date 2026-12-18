import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { FileUpload } from "../registry/uiora/blocks/file-upload/file-upload";
import { setReducedMotion } from "./test-utils";

function fileOf(name: string, type: string, size = 8) {
  return new File([new Uint8Array(size)], name, { type });
}

function inputOf(container: HTMLElement) {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("Missing file input");
  return input;
}

function chooseFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, "files", { configurable: true, value: files });
  fireEvent.change(input);
}

describe("FileUpload", () => {
  it("rejects a file whose type is not accepted", async () => {
    setReducedMotion(true);
    const { container } = render(<FileUpload accept=".pdf,.md" />);

    chooseFiles(inputOf(container), [fileOf("photo.png", "image/png")]);

    expect(screen.getByText("This file type is not accepted.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 file needs attention.");
  });

  it("reports a file that exceeds maxSize", async () => {
    setReducedMotion(true);
    const { container } = render(<FileUpload maxSize={10} />);

    chooseFiles(inputOf(container), [fileOf("brief.pdf", "application/pdf", 24)]);

    expect(screen.getByText("File is larger than 10 B.")).toBeInTheDocument();
  });

  it("uploads accepted files and reports progress", async () => {
    setReducedMotion(true);
    let progress: ((percent: number) => void) | undefined;
    const onUpload = vi.fn(
      (_file: File, options: { onProgress: (percent: number) => void; signal: AbortSignal }) =>
        new Promise<void>((resolve) => {
          progress = options.onProgress;
          queueMicrotask(() => options.onProgress(40));
          setTimeout(resolve, 20);
        }),
    );
    const { container } = render(<FileUpload accept=".pdf" onUpload={onUpload} />);

    chooseFiles(inputOf(container), [fileOf("brief.pdf", "application/pdf")]);

    await waitFor(() => expect(progress).toBeTypeOf("function"));
    expect((await screen.findAllByText("Uploaded")).length).toBeGreaterThan(0);
    expect(screen.getByRole("status")).toHaveTextContent("brief.pdf uploaded.");
  });

  it("marks a failed upload and retries it", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onUpload = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(undefined);
    const { container } = render(<FileUpload onUpload={onUpload} />);

    chooseFiles(inputOf(container), [fileOf("brief.pdf", "application/pdf")]);
    const retry = await screen.findByRole("button", { name: "Retry brief.pdf" });
    expect(screen.getByRole("status")).toHaveTextContent("brief.pdf could not be uploaded.");

    await user.click(retry);

    expect((await screen.findAllByText("Uploaded")).length).toBeGreaterThan(0);
    expect(onUpload).toHaveBeenCalledTimes(2);
  });

  it("removes a file and moves focus to the next remove button", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<FileUpload multiple />);

    chooseFiles(inputOf(container), [
      fileOf("one.pdf", "application/pdf"),
      fileOf("two.pdf", "application/pdf"),
    ]);

    await user.click(screen.getByRole("button", { name: "Remove one.pdf" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Remove two.pdf" })).toHaveFocus(),
    );
    await waitFor(() => expect(screen.queryByText("one.pdf")).not.toBeInTheDocument());
  });

  it("aborts an in-flight upload when the file is removed", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    const onUpload = vi.fn(
      (_file: File, options: { signal: AbortSignal }) =>
        new Promise<void>((_resolve, reject) => {
          signal = options.signal;
          options.signal.addEventListener("abort", () => reject(new Error("aborted")), {
            once: true,
          });
        }),
    );
    const { container } = render(<FileUpload onUpload={onUpload} />);

    chooseFiles(inputOf(container), [fileOf("brief.pdf", "application/pdf")]);
    await user.click(await screen.findByRole("button", { name: "Remove brief.pdf" }));

    expect(signal?.aborted).toBe(true);
  });

  it("opens the file picker from Enter and Space", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<FileUpload label="Upload brief" />);
    const dropzone = screen.getByRole("button", { name: /Upload brief/ });
    const input = inputOf(container);
    const click = vi.spyOn(input, "click").mockImplementation(() => undefined);

    dropzone.focus();
    await user.keyboard("{Enter}");
    expect(click).toHaveBeenCalledTimes(1);

    await user.keyboard(" ");
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <FileUpload
        label="Upload brief"
        description="PDF or markdown, up to 10 MB."
        accept=".pdf,.md"
        maxSize={10 * 1024 * 1024}
      />,
    );
    chooseFiles(inputOf(container), [fileOf("brief.pdf", "application/pdf")]);

    expect(await axe(container)).toHaveNoViolations();
  });
});
