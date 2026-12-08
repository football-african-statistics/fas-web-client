import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../test/test-utils";
import Pagination, { pageRange } from "./Pagination";

describe("Pagination", () => {
  it("muestra un rango amplio alrededor de la página actual", () => {
    expect(pageRange(100, 500)).toEqual([
      1,
      "ellipsis-1",
      95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105,
      "ellipsis-105",
      500,
    ]);
  });

  it("muestra más números cuando la página está cerca del final", () => {
    const pages = pageRange(98, 100);
    expect(pages).toContain(93);
    expect(pages).toContain(94);
    expect(pages).toContain(100);
    expect(pages).not.toContain(92);
  });

  it("salta directamente a una página numerada", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={1}
        totalPages={100}
        onPageChange={onPageChange}
        previousLabel="Previous"
        nextLabel="Next"
      />,
    );

    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await userEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("mantiene Previous/Next y los deshabilita en los extremos", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} totalPages={10} onPageChange={onPageChange} />);

    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Next/ })).toBeEnabled();
  });
});