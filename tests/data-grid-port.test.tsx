import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { DataGrid } from "../registry/uiora/data-grid/data-grid";
import type {
  DataGridColumn,
  DataGridRow,
} from "../registry/uiora/data-grid/data-grid";
import { setReducedMotion } from "./test-utils";

const columns: DataGridColumn[] = [
  { key: "name", header: "Name", width: 180 },
  { key: "value", header: "Value", type: "number", width: 120 },
];

function makeRows(count: number): DataGridRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `row-${index}`,
    name: `Account ${index + 1}`,
    value: index * 10,
  }));
}

describe("data grid", () => {
  it("renders only the visible window of a 10,000-row dataset", () => {
    setReducedMotion(true);
    const { container } = render(
      <DataGrid
        columns={columns}
        defaultRows={makeRows(10_000)}
        label="Accounts"
        rowNumbers={false}
        selectable={false}
        editable={false}
        showToolbar={false}
        showFooter={false}
        maxHeight={400}
      />,
    );
    const grid = screen.getByRole("grid", { name: "Accounts" });
    expect(grid).toHaveAttribute("aria-rowcount", "10001");
    expect(screen.getAllByRole("row").length).toBeLessThan(25);

    const scroller = grid.parentElement;
    expect(scroller).not.toBeNull();
    if (!scroller) return;
    scroller.scrollTop = 10_000 * 40;
    fireEvent.scroll(scroller);

    const rows = screen
      .getAllByRole("row")
      .map((row) => Number(row.getAttribute("aria-rowindex")))
      .filter((index) => Number.isFinite(index) && index > 1);
    expect(rows.length).toBeLessThan(25);
    expect(Math.min(...rows)).toBeGreaterThan(9_900);
    expect(container.querySelectorAll('[data-loading="true"]').length).toBe(0);
  });

  it("shows empty, loading, and error states", async () => {
    setReducedMotion(true);
    const { rerender } = render(
      <DataGrid
        columns={columns}
        defaultRows={[]}
        label="Accounts"
        showToolbar={false}
        showFooter={false}
      />,
    );
    expect(screen.getByText("No rows to show")).toBeInTheDocument();

    rerender(
      <DataGrid
        columns={columns}
        dataSource={{
          rows: () => new Promise(() => undefined),
        }}
        label="Accounts"
        showToolbar={false}
        showFooter={false}
      />,
    );
    expect(await screen.findByText("Loading rows")).toBeInTheDocument();

    rerender(
      <DataGrid
        columns={columns}
        defaultRows={[]}
        label="Accounts"
        error="Rows could not be loaded."
        showToolbar={false}
        showFooter={false}
      />,
    );
    expect(screen.getByText("Rows could not be loaded.")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    setReducedMotion(true);
    const { container } = render(
      <DataGrid
        columns={columns}
        defaultRows={makeRows(8)}
        label="Accounts"
        showToolbar={false}
        showFooter={false}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
