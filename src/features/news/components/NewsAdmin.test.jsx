import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import NewsAdmin from "./NewsAdmin";

const ARTICLE = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Osimhen joins Galatasaray",
  slug: "osimhen-joins-galatasaray",
  summary: null,
  body: "First paragraph.",
  coverImageUrl: null,
  category: "TRANSFER_ZONE",
  status: "DRAFT",
  relatedEntityType: null,
  relatedEntityId: null,
  publishedAt: null,
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-20T10:00:00.000Z",
};

const ADMIN = { auth: { user: { id: "u-admin", name: "Admin", email: "admin@fas.africa", role: "platform_admin" }, status: "idle", error: null } };
const callOf = (op) => graphqlRequest.mock.calls.find((c) => c[0].includes(`mutation ${op}`));

describe("NewsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      NewsList: { news: list([ARTICLE]) },
      NewsCreate: (v) => ({ newsCreate: { ...ARTICLE, ...v.input, id: "new" } }),
      NewsUpdate: (v) => ({ newsUpdate: { ...ARTICLE, ...v.input } }),
    });
  });

  it("lists the articles from the API, drafts included", async () => {
    render(<NewsAdmin />, { preloadedState: ADMIN });
    expect(await screen.findByText("Osimhen joins Galatasaray")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByText("Transfer zone")).toBeInTheDocument();
    expect(screen.getByText("20/11/2026")).toBeInTheDocument();
  });

  it("creates an article through newsCreate", async () => {
    render(<NewsAdmin />, { preloadedState: ADMIN });
    await screen.findByText("Osimhen joins Galatasaray");
    await userEvent.click(screen.getByRole("button", { name: "Create article" }));
    await userEvent.type(screen.getByPlaceholderText("Headline"), "Morocco win again");
    const [category, status] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(category, "CAF");
    await userEvent.selectOptions(status, "PUBLISHED");
    await userEvent.type(screen.getByPlaceholderText(/one paragraph per line/), "Line one{enter}Line two");
    const buttons = screen.getAllByRole("button", { name: "Create article" });
    await userEvent.click(buttons[buttons.length - 1]);

    await waitFor(() => expect(callOf("NewsCreate")).toBeTruthy());
    expect(callOf("NewsCreate")[1].input).toEqual({ title: "Morocco win again", category: "CAF", status: "PUBLISHED", body: "Line one\nLine two" });
    expect(callOf("NewsCreate")[2]).toEqual({ auth: true });
  });

  it("updates with the id inside the input and always sends category and status", async () => {
    render(<NewsAdmin />, { preloadedState: ADMIN });
    await screen.findByText("Osimhen joins Galatasaray");
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const title = screen.getByPlaceholderText("Headline");
    await userEvent.clear(title);
    await userEvent.type(title, "Osimhen signs");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(callOf("NewsUpdate")).toBeTruthy());
    expect(callOf("NewsUpdate")[1].input).toEqual({
      id: ARTICLE.id, title: "Osimhen signs", category: "TRANSFER_ZONE", status: "DRAFT", body: "First paragraph.",
    });
  });
});
