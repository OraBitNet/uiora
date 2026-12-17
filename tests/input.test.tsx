import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { Input } from "../registry/uiora/input/input";
import { setReducedMotion } from "./test-utils";

describe("Input", () => {
  it("connects the label, description, and error to the input", async () => {
    setReducedMotion(true);
    const { container } = render(
      <Input
        label="Email"
        description="Used for sign-in and notifications."
        error="Email is required."
      />,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");

    const describedBy = input.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(describedBy).toHaveLength(2);
    expect(document.getElementById(describedBy[0] ?? "")).toHaveTextContent(
      "Used for sign-in and notifications.",
    );
    expect(document.getElementById(describedBy[1] ?? "")).toHaveTextContent(
      "Email is required.",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required.");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("accepts typed text and omits aria-invalid when there is no error", async () => {
    const user = userEvent.setup();
    render(<Input label="Name" />);

    const input = screen.getByLabelText("Name");
    expect(input).not.toHaveAttribute("aria-invalid");

    await user.type(input, "Ada Lovelace");
    expect(input).toHaveValue("Ada Lovelace");
  });

  it("renders helper copy when reduced motion is requested", () => {
    setReducedMotion(true);
    render(<Input label="Name" description="Shown below the field." />);

    expect(screen.getByText("Shown below the field.")).toBeInTheDocument();
  });
});
