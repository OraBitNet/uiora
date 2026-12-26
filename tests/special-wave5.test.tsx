import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { DotGrid } from "../registry/uiora/dot-grid/dot-grid";
import { DotMatrixLoader } from "../registry/uiora/dot-matrix-loader/dot-matrix-loader";
import { FeedbackMorph } from "../registry/uiora/feedback-morph/feedback-morph";
import { FolderStack } from "../registry/uiora/folder-stack/folder-stack";
import { GooeyMenu } from "../registry/uiora/gooey-menu/gooey-menu";
import { HoloCard } from "../registry/uiora/holo-card/holo-card";
import { ImageTrail } from "../registry/uiora/image-trail/image-trail";
import { InfiniteMoodboard } from "../registry/uiora/infinite-moodboard/infinite-moodboard";
import { InkFluid } from "../registry/uiora/ink-fluid/ink-fluid";
import { InstallSnippet } from "../registry/uiora/install-snippet/install-snippet";
import { setReducedMotion } from "./test-utils";

describe("dot grid", () => {
  it("keeps the field decorative and the children interactive", () => {
    setReducedMotion(true);
    render(
      <DotGrid gap={20} style={{ height: 320 }}>
        <button type="button">Open the deck</button>
      </DotGrid>,
    );
    expect(screen.getByRole("button", { name: "Open the deck" })).toBeInTheDocument();
    expect(document.querySelector("canvas")).toBeInTheDocument();
  });
});

describe("dot matrix loader", () => {
  it("exposes progress and resolves into an image status", () => {
    setReducedMotion(true);
    const { rerender } = render(<DotMatrixLoader progress={0.4} label="Uploading file" />);
    const progress = screen.getByRole("progressbar", { name: "Uploading file" });
    expect(progress).toHaveAttribute("aria-valuenow", "40");

    rerender(<DotMatrixLoader state="success" successLabel="Upload complete" />);
    expect(screen.getByRole("img", { name: "Upload complete" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Upload complete");
  });
});

describe("feedback morph", () => {
  it("opens, selects a mood, submits, and confirms in place", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => undefined);
    render(<FeedbackMorph title="How was your visit?" onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(screen.getByRole("dialog", { name: "How was your visit?" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Good" }));
    await user.type(screen.getByLabelText("What worked well?"), "Fast and clear");
    await user.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ mood: "good", message: "Fast and clear" }));
    expect(screen.getAllByText("Thanks, we read every note").length).toBeGreaterThan(0);
  });
});

describe("folder stack", () => {
  const items = [
    { id: "one", src: "/one.webp", alt: "Lamp", title: "lamp.webp" },
    { id: "two", src: "/two.webp", alt: "Throw", title: "throw.webp" },
  ];

  it("opens the folder, previews a file, and returns focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<FolderStack items={items} label="Moodboard" defaultOpen />);
    const file = screen.getByRole("button", { name: "Preview lamp.webp" });
    await user.click(file);
    expect(screen.getByRole("dialog", { name: "lamp.webp" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(file).toHaveFocus();
  });
});

describe("gooey menu", () => {
  it("opens with the keyboard and moves through actions", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <GooeyMenu
        label="Create"
        items={[
          { label: "Note", icon: <span>N</span>, onSelect: vi.fn() },
          { label: "Task", icon: <span>T</span>, onSelect: vi.fn() },
        ]}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Create" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu", { name: "Create" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Note" })).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Task" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

describe("holo card", () => {
  it("flips with the keyboard and exposes the pressed state", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(
      <HoloCard
        label="Member card"
        front={<span>Front</span>}
        back={<span>Back</span>}
      />,
    );
    const card = screen.getByRole("button", { name: "Member card" });
    expect(card).toHaveAttribute("aria-pressed", "false");
    card.focus();
    await user.keyboard("{Enter}");
    expect(card).toHaveAttribute("aria-pressed", "true");
  });
});

describe("image trail", () => {
  it("keeps photos decorative and children readable", () => {
    setReducedMotion(true);
    render(
      <ImageTrail images={[{ src: "/one.webp", alt: "One" }]}>
        <p>Studio reel</p>
      </ImageTrail>,
    );
    expect(screen.getByText("Studio reel")).toBeInTheDocument();
    expect(screen.queryByAltText("One")).not.toBeInTheDocument();
  });
});

describe("infinite moodboard", () => {
  const photos = [
    { src: "/one.webp", alt: "First photo", width: 800, height: 600 },
    { src: "/two.webp", alt: "Second photo", width: 600, height: 800 },
  ];

  it("opens a photo and closes it with Escape", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<InfiniteMoodboard photos={photos} label="Board" cellSize={160} />);
    const photo = screen.getAllByRole("button", { name: "First photo" })[0];
    await user.click(photo);
    expect(screen.getByRole("dialog", { name: "First photo" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("ink fluid", () => {
  it("renders content and degrades cleanly without WebGL2", () => {
    setReducedMotion(true);
    render(<InkFluid style={{ height: 260 }}><h1>Ink hero</h1></InkFluid>);
    expect(screen.getByRole("heading", { name: "Ink hero" })).toBeInTheDocument();
    expect(document.querySelector("canvas")).toBeInTheDocument();
  });
});

describe("install snippet", () => {
  it("switches framework tabs, generates a key, and reports a copy", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onKeyGenerated = vi.fn();
    render(<InstallSnippet onKeyGenerated={onKeyGenerated} />);
    await user.click(screen.getByRole("tab", { name: "React" }));
    expect(screen.getAllByRole("region", { name: "Terminal snippet" })[0]).toHaveTextContent("npm install @pulse/react");
    await user.click(screen.getByRole("button", { name: "Generate key" }));
    await waitFor(() => expect(onKeyGenerated).toHaveBeenCalled(), { timeout: 2500 });
    expect(screen.getByText("Key ready")).toBeInTheDocument();
  });
});

describe("special wave 5 accessibility", () => {
  it("has no axe violations across the component batch", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <DotGrid style={{ height: 200 }} />
        <DotMatrixLoader label="Loading data" />
        <FeedbackMorph />
        <FolderStack items={[{ id: "one", src: "/one.webp", alt: "Lamp" }]} label="Assets" defaultOpen />
        <GooeyMenu items={[{ label: "Note", icon: <span>N</span> }]} />
        <HoloCard label="Member card" front={<span>Front</span>} back={<span>Back</span>} />
        <ImageTrail images={[{ src: "/one.webp" }]} />
        <InfiniteMoodboard photos={[{ src: "/one.webp", alt: "Photo", width: 800, height: 600 }]} cellSize={140} />
        <InkFluid style={{ height: 200 }}><p>Ink</p></InkFluid>
        <InstallSnippet />
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
