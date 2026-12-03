import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import RelatedNews from "./RelatedNews";

const TEAM_ID = "33333333-3333-4333-8333-333333333333";
const article = (over) => ({
  id: "a1",
  title: "Club news",
  slug: "club-news",
  summary: "Teaser.",
  body: "Body",
  coverImageUrl: null,
  category: "GENERAL",
  status: "PUBLISHED",
  relatedEntityType: "TEAM",
  relatedEntityId: TEAM_ID,
  publishedAt: "2026-11-20T09:00:00.000Z",
  createdAt: "2026-11-20T09:00:00.000Z",
  updatedAt: "2026-11-20T09:00:00.000Z",
  ...over,
});

beforeEach(() => graphqlRequest.mockReset());

describe("RelatedNews", () => {
  it("lists only the published articles linked to the entity, newest first", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      NewsList: {
        news: list([
          article({ id: "a1", title: "Older club news", publishedAt: "2026-11-01T09:00:00.000Z" }),
          article({ id: "a2", title: "Newer club news", publishedAt: "2026-11-21T09:00:00.000Z" }),
          article({ id: "a3", title: "Other club", relatedEntityId: "other" }),
          article({ id: "a4", title: "Player story", relatedEntityType: "PLAYER" }),
        ]),
      },
    });
    render(<RelatedNews entityType="TEAM" entityId={TEAM_ID} />);

    const links = await screen.findAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/news/a2", "/news/a1"]);
    expect(screen.getByText("Related news", { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Other club")).not.toBeInTheDocument();
    expect(screen.queryByText("Player story")).not.toBeInTheDocument();
  });

  it("renders nothing when the entity has no linked news", async () => {
    mockGraphqlByOperation(graphqlRequest, { NewsList: { news: list([article({ relatedEntityId: "other" })]) } });
    const { container } = render(<RelatedNews entityType="TEAM" entityId={TEAM_ID} />);
    await vi.waitFor(() => expect(graphqlRequest).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
