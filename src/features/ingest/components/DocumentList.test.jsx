import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";

const useDocuments = vi.fn();
vi.mock("../hooks/useIngest", () => ({
  useDocuments: (...args) => useDocuments(...args),
  useDocument: () => ({ data: null }),
  useDeleteDocument: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: false }),
  useReopenDocument: () => ({ mutate: vi.fn() }),
}));

import DocumentList from "./DocumentList";

const doc = (id) => ({
  id,
  status: "APPROVED",
  avStatus: "CLEAN",
  documentType: "MATCH_SHEET",
  originalFilename: `${id}.pdf`,
  createdAt: "2026-12-01T10:00:00Z",
});

const response = (page, totalPages) => ({
  data: {
    items: [doc(`doc-${page}`)],
    meta: {
      total: 2500,
      page,
      limit: 25,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  },
  isLoading: false,
  error: null,
});

describe("DocumentList pagination", () => {
  beforeEach(() => {
    useDocuments.mockReset();
  });

  it("muestra paginación numerada y salta a una página concreta", async () => {
    useDocuments.mockImplementation((_filters, page = 1) => response(page, 100));
    render(<DocumentList />);

    expect(screen.getByText(/Page 1 \/ 100/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Page 100" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(useDocuments).toHaveBeenLastCalledWith(expect.anything(), 2);
    expect(screen.getByRole("button", { name: "Page 100" })).toBeInTheDocument();
  });

  it("mantiene Previous/Next para avanzar sin recorrer todas las páginas", async () => {
    useDocuments.mockImplementation((_filters, page = 1) => response(page, 100));
    render(<DocumentList />);

    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(useDocuments).toHaveBeenLastCalledWith(expect.anything(), 2);
  });
});