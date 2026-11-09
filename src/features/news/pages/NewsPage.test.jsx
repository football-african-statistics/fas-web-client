import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import NewsPage from "./NewsPage";
import NewsArticlePage from "./NewsArticlePage";
import { generatedNews, newsById } from "../data/generatedNews";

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

  it("handles unknown news", () => {
    render(<Routes><Route path="/news/:id" element={<NewsArticlePage />} /></Routes>, { route: "/news/nope" });
    expect(screen.getByText("News not found.")).toBeInTheDocument();
  });
});
