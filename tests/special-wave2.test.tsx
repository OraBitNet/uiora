import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Briefcase, Moon } from "lucide-react";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { CardToArticle } from "../registry/uiora/card-to-article/card-to-article";
import { ControlCenter } from "../registry/uiora/control-center/control-center";
import { CoverFlow } from "../registry/uiora/cover-flow/cover-flow";
import { DateReel } from "../registry/uiora/date-reel/date-reel";
import { setReducedMotion } from "./test-utils";

const fixedToday = new Date(2026, 8, 24);

describe("date reel", () => {
  it("turns the day reel with the arrow keys and exposes the full value", () => {
    setReducedMotion(true);
    render(
      <DateReel
        mode="date"
        today={fixedToday}
        defaultValue={new Date(2026, 8, 24)}
        locale="en-US"
        label="Publish date"
        intro={false}
      />,
    );

    const day = screen.getByRole("spinbutton", { name: "Day" });
    expect(day).toHaveAttribute("aria-valuetext", "Thu, Sep 24");
    day.focus();
    fireEvent.keyDown(day, { key: "ArrowDown" });
    expect(day).toHaveAttribute("aria-valuetext", "Fri, Sep 25");
    fireEvent.keyDown(day, { key: "Home" });
    expect(day).toHaveAttribute("aria-valuetext", "Tue, Sep 1");
  });

  it("renders every reel as a spinbutton in datetime mode", () => {
    setReducedMotion(true);
    render(
      <DateReel
        today={fixedToday}
        defaultValue={new Date(2026, 8, 24, 9, 30)}
        locale="en-US"
        intro={false}
      />,
    );
    for (const name of ["Date", "Hour", "Minute", "AM or PM"]) {
      expect(screen.getByRole("spinbutton", { name })).toBeInTheDocument();
    }
  });
});

const covers = [
  { id: "one", title: "First cover", subtitle: "North shore", image: "/media/photos/sea-at-dusk.jpg" },
  { id: "two", title: "Second cover", subtitle: "Dune line", image: "/media/photos/terracotta-waves.jpg" },
  { id: "three", title: "Third cover", subtitle: "Red house", image: "/media/photos/house-red.webp" },
];

describe("cover flow", () => {
  it("steps between covers with the arrow keys and marks the front card", () => {
    setReducedMotion(true);
    render(<CoverFlow items={covers} label="Field notes" defaultIndex={1} />);
    const stage = screen.getByRole("group", { name: "Field notes covers" });
    expect(screen.getByRole("button", { name: "2 of 3: Second cover" })).toHaveAttribute("aria-current", "true");
    stage.focus();
    fireEvent.keyDown(stage, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "3 of 3: Third cover" })).toHaveAttribute("aria-current", "true");
    fireEvent.keyDown(stage, { key: "Home" });
    expect(screen.getByRole("button", { name: "1 of 3: First cover" })).toHaveAttribute("aria-current", "true");
  });

  it("selects a side cover when it is clicked", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(<CoverFlow items={covers} label="Field notes" defaultIndex={0} onIndexChange={onIndexChange} />);
    await user.click(screen.getByRole("button", { name: "2 of 3: Second cover", hidden: true }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it("jumps directly when a carousel indicator is pressed", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(
      <CoverFlow items={covers} label="Field notes" onIndexChange={onIndexChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Show Third cover" }));
    expect(onIndexChange).toHaveBeenCalledWith(2);
    expect(
      screen.getByRole("button", { name: "3 of 3: Third cover" }),
    ).toHaveAttribute("aria-current", "true");
  });
});

const stories = [
  {
    id: "story-one",
    title: "A room with a long view",
    excerpt: "Notes from the edge of the water.",
    image: "/media/photos/lamp.webp",
    meta: "4 min read",
    body: <p>The morning arrived quietly and stayed that way.</p>,
  },
  {
    id: "story-two",
    title: "The table at the end",
    excerpt: "On feeding people without fuss.",
    image: "/media/photos/tasting-plate.webp",
    meta: "3 min read",
    body: <p>Everything was already on the table when the door opened.</p>,
  },
];

describe("card to article", () => {
  it("opens an article dialog, traps the reading surface, and returns focus on Escape", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<CardToArticle items={stories} onValueChange={onValueChange} closeLabel="Close story" />);

    const card = screen.getByRole("button", { name: "A room with a long view" });
    await user.click(card);
    expect(onValueChange).toHaveBeenCalledWith("story-one");
    const dialog = screen.getByRole("dialog", { name: "A room with a long view" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByRole("button", { name: "Close story" })).toBeInTheDocument();
    expect(within(dialog).getByText("The morning arrived quietly and stayed that way.")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await waitFor(() => expect(screen.getByRole("button", { name: "A room with a long view" })).toHaveFocus());
  });

  it("opens a card with the keyboard", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<CardToArticle items={stories} />);
    const card = screen.getByRole("button", { name: "The table at the end" });
    card.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "The table at the end" })).toBeInTheDocument();
  });
});

const modes = [
  { id: "deep", label: "Deep work", icon: Briefcase, description: "Only direct mentions get through", defaultMinutes: 45 },
  { id: "rest", label: "Rest", icon: Moon, description: "Everything waits", defaultMinutes: 30 },
];

const channels = [
  { id: "mentions", label: "Mentions", description: "Direct mentions", defaultOn: true },
  { id: "deploys", label: "Deploys", description: "Release failures", defaultOn: false },
];

const people = [
  { id: "emma", name: "Emma Collins", avatar: "/media/people/emma-collins.svg" },
  { id: "marcus", name: "Marcus Johnson", avatar: "/media/people/marcus-johnson.svg" },
];

describe("control center", () => {
  it("opens the focus detail, chooses a mode, and starts a session", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onStateChange = vi.fn();
    render(
      <ControlCenter
        focusModes={modes}
        channels={channels}
        people={people}
        onStateChange={onStateChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Focus session settings" }));
    const dialog = screen.getByRole("dialog", { name: "Focus" });
    expect(within(dialog).getByRole("radiogroup", { name: "Focus mode" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("radio", { name: /Rest/ }));
    await user.click(within(dialog).getByRole("button", { name: "Start session" }));

    expect(onStateChange).toHaveBeenCalled();
    const last = onStateChange.mock.calls.at(-1)?.[0] as { focus: { mode: string } | null };
    expect(last.focus?.mode).toBe("rest");
  });

  it("adjusts the volume meter with the keyboard and toggles a channel", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<ControlCenter focusModes={modes} channels={channels} people={people} />);

    const meter = screen.getByRole("slider", { name: "Alert volume" });
    meter.focus();
    fireEvent.keyDown(meter, { key: "ArrowRight" });
    expect(meter).toHaveAttribute("aria-valuetext", "61 percent");

    await user.click(screen.getByRole("button", { name: "Notification settings" }));
    const toggle = screen.getByRole("switch", { name: "Mentions" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("returns focus to the tile control after its detail closes", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<ControlCenter focusModes={modes} channels={channels} people={people} />);

    await user.click(screen.getByRole("button", { name: "Focus session settings" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Focus session settings" })).toHaveFocus();
    });
    expect(screen.queryByRole("dialog", { name: "Focus" })).not.toBeInTheDocument();
  });
});

describe("special wave two accessibility", () => {
  it("has no axe violations across the four components", async () => {
    setReducedMotion(true);
    const { container } = render(
      <div>
        <DateReel mode="date" today={fixedToday} defaultValue={new Date(2026, 8, 24)} intro={false} />
        <CoverFlow items={covers} label="Field notes" />
        <CardToArticle items={stories} />
        <ControlCenter focusModes={modes} channels={channels} people={people} />
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
