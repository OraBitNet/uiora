import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { ObservabilityTrace } from "../registry/uiora/observability-trace/observability-trace";
import { setReducedMotion } from "./test-utils";

const spans = [
  { id: "root", name: "GET /orders", service: "gateway", start: 0, duration: 480 },
  { id: "db", name: "orders.list", service: "database", parent: "root", start: 90, duration: 250, slow: true },
  { id: "mail", name: "email.send", service: "email", parent: "root", start: 380, duration: 80, error: "503" },
];

describe("ObservabilityTrace", () => {
  it("describes the slow and failed spans without adding tab stops", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(
      <>
        <button type="button">Before diagram</button>
        <ObservabilityTrace spans={spans} caption="Trace completed across three services." />
        <button type="button">After diagram</button>
      </>,
    );

    const diagram = screen.getByRole("img", {
      name: /GET \/orders.*gateway.*database.*email.*Slow span orders\.list.*Error: email\.send 503/i,
    });
    expect(diagram).toBeInTheDocument();
    expect(screen.getByText("Trace completed across three services.")).toBeInTheDocument();
    expect(screen.getByText("Gateway")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();

    const before = screen.getByRole("button", { name: "Before diagram" });
    before.focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "After diagram" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("supports localized labels and hidden maps", () => {
    setReducedMotion(true);
    render(
      <ObservabilityTrace
        spans={spans}
        hideMap
        labels={{ slow: "最慢", error: "错误", spans: "跨度", services: "服务" }}
      />,
    );
    expect(screen.getByRole("img", { name: /最慢 span orders\.list.*错误: email\.send 503/ })).toBeInTheDocument();
    expect(screen.queryByText("Service map")).not.toBeInTheDocument();
  });
});
