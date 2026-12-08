import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import CrudPanel from "./CrudPanel";

const baseProps = {
  id: "test",
  title: "Test",
  fields: [],
  columns: [{ key: "name", label: "Name" }],
  rows: [{ id: "1", name: "Row" }],
  onCreate: vi.fn(),
  onUpdate: vi.fn(),
  toFormValues: (row) => ({ name: row.name }),
};

describe("CrudPanel pagination", () => {
  it("permite saltar a una página numerada además de Prev/Next", async () => {
    const onPageChange = vi.fn();
    render(
      <CrudPanel
        {...baseProps}
        page={1}
        totalPages={100}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("1 / 100")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(screen.getByRole("button", { name: /Prev/ })).toBeDisabled();
  });

  it("no muestra paginación con una sola página", () => {
    render(
      <CrudPanel
        {...baseProps}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });
});