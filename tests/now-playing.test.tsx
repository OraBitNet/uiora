import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import {
  NowPlaying,
  nowPlayingGeometry,
  type NowPlayingTrack,
} from "../registry/uiora/now-playing/now-playing";
import { setReducedMotion } from "./test-utils";

const tracks: NowPlayingTrack[] = [
  {
    id: "one",
    title: "Sea at dusk",
    artist: "Quiet rooms",
    duration: 212,
    artwork: "/media/photos/sea-at-dusk.jpg",
    artworkAlt: "Sea below a fading sky",
  },
  {
    id: "two",
    title: "Glass carafe",
    artist: "Mira Vale",
    duration: 188,
    artwork: "/media/photos/glass-carafe.jpg",
  },
];

describe("NowPlaying", () => {
  it("maps one continuous geometry from mini to the full iOS-style shell", () => {
    const mini = nowPlayingGeometry(0, 336);
    const middle = nowPlayingGeometry(0.5, 336);
    const expanded = nowPlayingGeometry(1, 336);

    expect(mini.height).toBe(64);
    expect(expanded.height).toBe(402);
    expect(mini.play.size).toBe(44);
    expect(expanded.play.size).toBe(52);
    expect(mini.artScale).toBeLessThan(middle.artScale);
    expect(middle.artScale).toBeLessThan(expanded.artScale);
    expect(expanded.play.x).toBeLessThan(mini.play.x);
    expect(middle.play.x).toBeGreaterThan(expanded.play.x);
    expect(middle.play.x).toBeLessThan(mini.play.x);
    expect(mini.artWidth * mini.artScale).toBeCloseTo(44);
    expect(mini.artRadius * mini.artScale).toBeCloseTo(10);
    expect(middle.artRadius * middle.artScale).toBeCloseTo(11);
    expect(expanded.artRadius * expanded.artScale).toBeCloseTo(12);
  });

  it("collapses with Escape and returns focus to the expand control", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(
      <NowPlaying
        tracks={tracks}
        defaultExpanded
      />,
    );

    const collapse = screen.getByRole("button", { name: "Collapse player" });
    const play = screen.getByRole("button", { name: "Play" });
    expect(container.querySelectorAll("img")).toHaveLength(1);
    collapse.focus();
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{Escape}");

    const expand = await screen.findByRole("button", { name: "Expand player" });
    await waitFor(() => expect(expand).toHaveFocus());
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Play" })).toBe(play);
  });

  it("supports keyboard seeking and reports the new position", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSeek = vi.fn();
    render(
      <NowPlaying
        tracks={tracks}
        defaultExpanded
        onSeek={onSeek}
      />,
    );

    const slider = screen.getByRole("slider", { name: "Playback position" });
    slider.focus();
    await user.keyboard("{End}");

    expect(slider).toHaveAttribute("aria-valuetext", "3:32 of 3:32");
    expect(onSeek).toHaveBeenLastCalledWith(212);
    await user.keyboard("{PageDown}");
    expect(onSeek).toHaveBeenLastCalledWith(182);
  });

  it("restarts a track from Previous after three seconds instead of skipping", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onSeek = vi.fn();
    const onIndexChange = vi.fn();
    render(
      <NowPlaying
        tracks={tracks}
        defaultExpanded
        currentTime={4}
        onSeek={onSeek}
        onIndexChange={onIndexChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Previous track" }));
    expect(onSeek).toHaveBeenCalledWith(0);
    expect(onIndexChange).not.toHaveBeenCalled();
    expect(screen.getByRole("slider", { name: "Playback position" })).toHaveAttribute(
      "aria-valuetext",
      "0:00 of 3:32",
    );
  });
});
