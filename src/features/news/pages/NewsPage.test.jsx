import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import NewsPage from "./NewsPage";
import NewsArticlePage from "./NewsArticlePage";
import { generatedNews, newsById } from "../data/generatedNews";
import { articleParagraphs } from "../components/newsText";

const PLAYER_ID = "22222222-2222-4222-8222-222222222222";
const article = (over) => ({
  id: "11111111-1111-4111-8111-111111111111",
  title: "Editorial: the season so far",
  slug: "editorial",
  summary: "A short teaser.",
  body: "<p>First <b>paragraph</b> &amp; more.</p><script>alert(1)</script><p>Second one.</p>",
  coverImageUrl: null,
  category: "GENERAL",
  status: "PUBLISHED",
  relatedEntityType: "PLAYER",
  relatedEntityId: PLAYER_ID,
  publishedAt: "2026-11-23T09:00:00.000Z",
  createdAt: "2026-11-22T09:00:00.000Z",
  updatedAt: "2026-11-23T09:00:00.000Z",
  ...over,
});

beforeEach(() => {
  graphqlRequest.mockReset();
  mockGraphqlByOperation(graphqlRequest, {});
});

describe("articleParagraphs", () => {
  it("turns HTML or plain text into text paragraphs, one per line", () => {
    expect(articleParagraphs("<p>A <i>b</i></p><p>C &lt;3</p>")).toEqual(["A b", "C <3"]);
    expect(articleParagraphs("Line one\n\nLine two\nLine three")).toEqual(["Line one", "Line two", "Line three"]);
    expect(articleParagraphs(null)).toEqual([]);
  });
});

describe("editorial news from the API", () => {
  it("lists only the published articles, newest first, next to the generated news", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      NewsList: (v) => {
        expect(v.status).toBe("PUBLISHED");
        return { news: list([article(), article({ id: "33333333-3333-4333-8333-333333333333", title: "A draft", status: "DRAFT" })]) };
      },
    });
    render(<NewsPage />);
    expect((await screen.findAllByText("Editorial: the season so far")).length).toBeGreaterThan(0);
    expect(screen.queryByText("A draft")).not.toBeInTheDocument();
    expect(document.querySelectorAll(".news-card, .news-list-item")).toHaveLength(generatedNews().length + 1);
    expect(document.querySelector(".news-card").getAttribute("href")).toBe("/news/11111111-1111-4111-8111-111111111111");
  });

  it("shows an article as plain text, with its summary and a link to the linked player", async () => {
    mockGraphqlByOperation(graphqlRequest, { NewsList: { news: list([article()]) } });
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: "/news/11111111-1111-4111-8111-111111111111" });
    expect(await screen.findByRole("heading", { name: "Editorial: the season so far" })).toBeInTheDocument();
    expect(screen.getByText("A short teaser.")).toBeInTheDocument();
    expect(screen.getByText("First paragraph & more.")).toBeInTheDocument();
    expect(screen.getByText("Second one.")).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
    expect(screen.getByRole("link", { name: /Player page/ })).toHaveAttribute("href", `/player/${PLAYER_ID}`);
  });

  it("fetches an older published article by id when it is not in the list", async () => {
    const id = "44444444-4444-4444-8444-444444444444";
    mockGraphqlByOperation(graphqlRequest, { NewsItem: { newsItem: article({ id, title: "From the archive", relatedEntityId: null }) } });
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: `/news/${id}` });
    expect(await screen.findByRole("heading", { name: "From the archive" })).toBeInTheDocument();
  });

  it("does not show an unpublished article", async () => {
    const id = "55555555-5555-4555-8555-555555555555";
    mockGraphqlByOperation(graphqlRequest, { NewsItem: { newsItem: article({ id, status: "DRAFT" }) } });
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: `/news/${id}` });
    expect(await screen.findByText("News not found.")).toBeInTheDocument();
  });
});

describe("generated news", () => {
  it("builds dated news from real results and standings, newest first", () => {
    const all = generatedNews();
    expect(all.length).toBeGreaterThan(15);
    for (let i = 1; i < all.length; i++) expect(all[i - 1].date >= all[i].date).toBe(true);
    const afcon = newsById("afcon-2025-champion");
    expect(afcon.params.champion.iso).toBe("MA");
    expect(afcon.params.score).toBe("3-0");
    expect(all.some((n) => n.kind === "leader")).toBe(true);
  });
});

describe("NewsPage", () => {
  it("shows the header, the category tabs and links every news to its article", () => {
    render(<NewsPage />);
    expect(screen.getByText("African football news", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /International/ })).toBeInTheDocument();
    const links = [...document.querySelectorAll(".news-card, .news-list-item")];
    expect(links.length).toBe(generatedNews().length);
    for (const a of links) expect(a.getAttribute("href")).toMatch(/^\/news\//);
  });

  it("filters by category", () => {
    render(<NewsPage />, { route: "/news?tab=league" });
    expect(screen.getAllByText(/top the/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/win the AFCON/)).not.toBeInTheDocument();
  });
});

describe("NewsArticlePage", () => {
  it("tells the story with the match and links to the competition", () => {
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: "/news/afcon-2025-champion" });
    expect(screen.getByRole("heading", { name: "Morocco win the AFCON 2025" })).toBeInTheDocument();
    expect(screen.getByText(/after beating Senegal 3-0 in the final\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Competition/ })).toHaveAttribute("href", "/international/afcon");
    expect(document.querySelectorAll(".intl-match")).toHaveLength(1);
  });

  it("handles unknown news", async () => {
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: "/news/nope" });
    expect(await screen.findByText("News not found.")).toBeInTheDocument();
  });
});
