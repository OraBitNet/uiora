import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import {
  LightboxGallery,
  lightboxFit,
  lightboxFrame,
} from "../registry/uiora/lightbox-gallery/lightbox-gallery";
import { setReducedMotion } from "./test-utils";

const images = [
  { src: "/one.webp", width: 1200, height: 800, alt: "Harbor", title: "Harbor", caption: "Low tide" },
  { src: "/two.webp", width: 800, height: 1200, alt: "Studio", title: "Studio" },
];

describe("LightboxGallery", () => {
  it("fits images into the viewer stage independent of resource dimensions", () => {
    const image = { width: 1200, height: 1200 };
    expect(lightboxFit(image, 800, 600)).toEqual({ width: 380, height: 380 });
    expect(lightboxFrame(image, 800, 600)).toEqual({
      width: 380,
      height: 380,
      left: 210,
      top: 72,
    });
  });

  it("opens the current photo, navigates and zooms with the keyboard, then restores focus", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<LightboxGallery images={images} label="Field notes" />);

    const first = screen.getByRole("button", { name: "Open Harbor, photo 1 of 2" });
    await user.click(first);
    expect(screen.getByRole("dialog", { name: "Field notes viewer" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Close viewer" })).toHaveFocus());

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Studio")).toBeInTheDocument();
    await user.keyboard("+");
    expect(screen.getByRole("button", { name: "Zoom out" })).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Open Studio, photo 2 of 2" })).toHaveFocus();
  });

  it("centers the slide track inside the stage without conflicting with drag translation", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<LightboxGallery images={images} label="Field notes" />);

    await user.click(screen.getByRole("button", { name: /Open Harbor/ }));
    const expected = lightboxFrame({ width: 1200, height: 800 }, window.innerWidth, window.innerHeight);
    const track = document.querySelector<HTMLElement>("[data-lightbox-track]");

    const second = lightboxFrame(images[1], window.innerWidth, window.innerHeight);
    expect(track).toHaveStyle({ width: `${window.innerWidth * images.length}px` });
    expect(track?.firstElementChild).toHaveStyle({ width: `${expected.width}px`, marginInline: `${expected.left}px` });
    expect(track?.lastElementChild).toHaveStyle({ width: `${second.width}px`, marginInline: `${second.left}px` });
  });

  it("moves both photos on one unclipped track while dragging and commits on release", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<LightboxGallery images={images} label="Field notes" />);
    await user.click(screen.getByRole("button", { name: /Open Harbor/ }));

    const stage = document.querySelector<HTMLElement>("[data-lightbox-stage]");
    expect(stage).not.toBeNull();
    if (!stage) return;
    fireEvent.pointerDown(stage, {
      pointerId: 2,
      pointerType: "mouse",
      button: 0,
      clientX: 300,
      clientY: 200,
    });
    fireEvent.pointerMove(stage, {
      pointerId: 2,
      pointerType: "mouse",
      clientX: 180,
      clientY: 200,
    });

    const track = stage.querySelector<HTMLElement>("[data-lightbox-track]");
    expect(stage.style.clipPath).toBe("");
    await waitFor(() => expect(track?.style.transform).toContain("-120px"));
    expect(track?.firstElementChild).toHaveAttribute("data-lightbox-current");
    fireEvent.pointerUp(stage, { pointerId: 2, clientX: 180, clientY: 200 });
    expect(track?.lastElementChild).toHaveAttribute("data-lightbox-current");
  });

  it("has no accessibility violations in the grid and open viewer", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<LightboxGallery images={images} label="Field notes" />);
    expect(await axe(container)).toHaveNoViolations();

    await user.click(screen.getByRole("button", { name: /Open Harbor/ }));
    const dialog = screen.getByRole("dialog", { name: "Field notes viewer" });
    expect(await axe(dialog)).toHaveNoViolations();
  });
});
