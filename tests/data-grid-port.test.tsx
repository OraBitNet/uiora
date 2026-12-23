import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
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

  it("edits the raw value of a custom cell once on Enter and cancels on Escape", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const onRowsChange = vi.fn();
    const rows = makeRows(2);
    render(
      <DataGrid
        columns={[
          {
            ...columns[0],
            render: (_value, row, display) => (
              <strong>{row.id}: {display}</strong>
            ),
          },
        ]}
        defaultRows={rows}
        label="Accounts"
        onRowsChange={onRowsChange}
      />,
    );

    await user.dblClick(screen.getByText("row-0: Account 1"));
    const editor = screen.getByRole("textbox", { name: "Edit Name" });
    expect(editor).toHaveValue("Account 1");
    await user.clear(editor);
    await user.keyboard("Renewal{Enter}");
    expect(onRowsChange).toHaveBeenCalledTimes(1);
    expect(onRowsChange).toHaveBeenCalledWith([
      { ...rows[0], name: "Renewal" },
      rows[1],
    ]);
    expect(screen.getByText("row-0: Renewal")).toBeInTheDocument();
    expect(screen.getByRole("grid")).toHaveFocus();

    await user.keyboard("{F2}");
    expect(screen.getByRole("textbox", { name: "Edit Name" })).toHaveValue(
      "Account 2",
    );
    await user.keyboard("Discard{Escape}");
    expect(screen.getByText("row-1: Account 2")).toBeInTheDocument();
    expect(screen.getByRole("grid")).toHaveFocus();
    expect(onRowsChange).toHaveBeenCalledTimes(1);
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
