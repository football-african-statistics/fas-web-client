import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import CrudPanel from "./CrudPanel";
import { isoToDisplayDate, displayToIsoDate } from "./dateField";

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

describe("date fields", () => {
  it("convierte entre YYYY-MM-DD y DD/MM/YYYY", () => {
    expect(isoToDisplayDate("1990-03-12")).toBe("12/03/1990");
    expect(displayToIsoDate("12/03/1990")).toBe("1990-03-12");
    expect(displayToIsoDate("12/3/1990")).toBe("");
    expect(displayToIsoDate("")).toBe("");
  });

  it("convierte la fecha escrita a ISO antes de guardar", async () => {
    const onCreate = vi.fn().mockResolvedValue({});
    render(
      <CrudPanel
        {...baseProps}
        fields={[{ name: "dateOfBirth", label: "Date of birth", type: "date", required: true }]}
        onCreate={onCreate}
        toFormValues={() => ({})}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Add/ }));
    await userEvent.type(screen.getByLabelText("Date (DD/MM/YYYY)"), "12031990");
    await userEvent.click(screen.getByRole("button", { name: /Add/ }));
    expect(onCreate).toHaveBeenCalledWith({ dateOfBirth: "1990-03-12" });
  });

  it("muestra DD/MM/YYYY al editar una fecha guardada", async () => {
    render(
      <CrudPanel
        {...baseProps}
        rows={[{ id: "1", name: "Row", dateOfBirth: "1990-03-12" }]}
        fields={[{ name: "dateOfBirth", label: "Date of birth", type: "date" }]}
        toFormValues={(row) => ({ dateOfBirth: String(row.dateOfBirth).slice(0, 10) })}
        editable
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Edit/ }));
    const input = screen.getByLabelText("Date (DD/MM/YYYY)");
    expect(input.value).toBe("12/03/1990");
    expect(input.getAttribute("type")).toBeNull();
  });
});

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