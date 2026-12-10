import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, fireEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";
import FascastPage from "./FascastPage";
import { fascastEpisodes, seasonOf } from "../data/episodes";
import { generatedNews } from "../../news/data/generatedNews";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

beforeEach(() => {
  graphqlRequest.mockReset();
  mockGraphqlByOperation(graphqlRequest, {});
});

describe("FASCAST episodes", () => {
  it("builds one episode per week with news, newest first and numbered from the oldest", () => {
    const eps = fascastEpisodes();
    expect(eps.length).toBeGreaterThan(5);
    expect(eps.at(-1).number).toBe(1);
    expect(eps[0].number).toBe(eps.length);
    for (let i = 1; i < eps.length; i++)
      expect(eps[i - 1].date >= eps[i].date).toBe(true);
    // cada noticia desde el inicio del pódcast sale en un solo episodio
    const ids = eps.flatMap((e) => e.topics.map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(
      generatedNews().filter((n) => n.date >= "2025-08-01").length,
    );
  });

  it("is deterministic and has no audio until the API supports it", () => {
    const a = fascastEpisodes().map((e) => [e.id, e.minutes]);
    expect(fascastEpisodes().map((e) => [e.id, e.minutes])).toEqual(a);
    expect(
      fascastEpisodes().every(
        (e) => e.audioUrl === null && e.minutes >= 28 && e.minutes <= 75,
      ),
    ).toBe(true);
  });

  it("puts August–July in the same football season", () => {
    expect(seasonOf("2025-08-01")).toBe("2025-26");
    expect(seasonOf("2026-07-31")).toBe("2025-26");
    expect(seasonOf("2026-10-05")).toBe("2026-27");
  });
});

describe("FascastPage", () => {
  const latest = () => fascastEpisodes()[0];

  it("falls back to the generated episodes when the API has none", async () => {
    render(<FascastPage />);
    expect(screen.getByText("🎙️ FASCAST")).toBeInTheDocument();
    expect(
      screen.getAllByText(new RegExp(`Episode ${latest().number} `)).length,
    ).toBeGreaterThan(0);
    const links = screen
      .getAllByRole("link")
      .filter((a) => a.getAttribute("href")?.startsWith("/news/"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      latest().topics.map((n) => `/news/${n.id}`),
    );
  });

  it("tells the audio is coming soon when play is pressed", () => {
    render(<FascastPage />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByRole("status")).toHaveTextContent(/available soon/);
  });

  it("filters by season and opens the episode chosen in the list", () => {
    render(
      <Routes>
        <Route path="*" element={<FascastPage />} />
      </Routes>,
      { route: "/fascast?tab=2025-26" },
    );
    const items = screen
      .getAllByRole("button", { pressed: false })
      .concat(screen.getAllByRole("button", { pressed: true }));
    const old = fascastEpisodes().filter((e) => e.season === "2025-26");
    expect(items).toHaveLength(old.length);
    const first = old.at(-1);
    fireEvent.click(screen.getAllByRole("button", { pressed: false }).at(-1));
    expect(
      screen.getAllByText(new RegExp(`Episode ${first.number} `))[0],
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent(
      `Episode ${first.number} `,
    );
  });

  it("shows published episodes from the API (audio/video) instead of generated ones", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      FascastEpisodes: () => ({
        fascastEpisodes: list([
          {
            id: "ep-real-1",
            podcastId: "p1",
            number: 1,
            title: "The real FASCAST premier",
            description: "Recorded audio and video.",
            format: "ANALYSIS",
            category: "CAF",
            language: "EN",
            season: "2026-27",
            durationSeconds: 1800,
            status: "PUBLISHED",
            audioUrl: "https://cdn/audio.mp3",
            videoUrl: null,
            coverUrl: null,
            relatedEntityType: null,
            relatedEntityId: null,
            publishedAt: "2026-10-05T10:00:00.000Z",
            createdAt: "2026-10-05T09:00:00.000Z",
            updatedAt: "2026-10-05T09:00:00.000Z",
          },
        ]),
      }),
    });
    render(<FascastPage />);
    expect(
      (await screen.findAllByText("The real FASCAST premier")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: "Play" }),
    ).not.toBeInTheDocument();
    expect(document.querySelector("audio")).toHaveAttribute(
      "src",
      "https://cdn/audio.mp3",
    );
    // Solo el episodio real: el archivo generado no aparece.
    expect(document.querySelectorAll(".fastv-item")).toHaveLength(1);
  });
});
