import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import {
  CartFly,
  CartFlyButton,
  CartFlyCart,
} from "../registry/uiora/cart-fly/cart-fly";
import { QuantityMorph } from "../registry/uiora/quantity-morph/quantity-morph";
import { setReducedMotion } from "./test-utils";

describe("cart fly", () => {
  it("adds an item and updates the cart count", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(
      <CartFly defaultCount={0} onAdd={onAdd}>
        <CartFlyCart label="Studio cart" />
        <CartFlyButton
          item={{ id: "mug", label: "Studio mug" }}
          addLabel="Add to cart"
        />
      </CartFly>,
    );

    await user.click(
      screen.getByRole("button", { name: "Add to cart Studio mug" }),
    );
    expect(onAdd).toHaveBeenCalledWith({
      id: "mug",
      label: "Studio mug",
    });
    expect(
      screen.getByRole("group", { name: "Studio cart, 1 item in cart" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Studio mug added. 1 item in cart.",
    );
  });

  it("keeps a controlled count fixed while reporting the next value", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onCountChange = vi.fn();
    render(
      <CartFly count={2} onCountChange={onCountChange}>
        <CartFlyCart label="Studio cart" />
        <CartFlyButton item={{ id: "mug", label: "Studio mug" }} />
      </CartFly>,
    );

    await user.click(
      screen.getByRole("button", { name: "Add Studio mug to cart" }),
    );
    expect(onCountChange).toHaveBeenCalledWith(3);
    expect(
      screen.getByRole("group", { name: "Studio cart, 2 items in cart" }),
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <CartFly>
        <CartFlyCart label="Studio cart" />
        <CartFlyButton item={{ id: "mug", label: "Studio mug" }} />
      </CartFly>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("quantity morph", () => {
  it("morphs from add into a bounded stepper and removes at the minimum", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <QuantityMorph
        label="Mug quantity"
        defaultValue={0}
        min={1}
        max={3}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Add" }));
    const spin = screen.getByRole("spinbutton", { name: "Mug quantity" });
    expect(spin).toHaveAttribute("aria-valuenow", "1");

    await user.click(
      screen.getByRole("button", { name: "Increase mug quantity" }),
    );
    expect(spin).toHaveAttribute("aria-valuenow", "2");

    await user.click(
      screen.getByRole("button", { name: "Decrease mug quantity" }),
    );
    expect(spin).toHaveAttribute("aria-valuenow", "1");

    await user.click(
      screen.getByRole("button", { name: "Remove mug quantity" }),
    );
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      1, 2, 1, 0,
    ]);
  });

  it("clears the full quantity with Delete and returns focus for adding again", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <QuantityMorph
        label="Mug quantity"
        defaultValue={3}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("spinbutton", { name: "Mug quantity" }));
    await user.keyboard("{Delete}");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole("button", { name: "Add" })).toHaveFocus();

    await user.keyboard("{Enter}");
    const spin = screen.getByRole("spinbutton", { name: "Mug quantity" });
    expect(spin).toHaveFocus();
    expect(spin).toHaveAttribute("aria-valuenow", "1");
    expect(onValueChange.mock.calls).toEqual([[0], [1]]);
  });

  it("respects a controlled quantity", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <QuantityMorph
        label="Mug quantity"
        value={2}
        min={1}
        max={4}
        onValueChange={onValueChange}
      />,
    );

    const spin = screen.getByRole("spinbutton", { name: "Mug quantity" });
    await user.click(
      screen.getByRole("button", { name: "Increase mug quantity" }),
    );
    expect(onValueChange).toHaveBeenCalledWith(3);
    expect(spin).toHaveAttribute("aria-valuenow", "2");
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <QuantityMorph label="Mug quantity" defaultValue={2} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
