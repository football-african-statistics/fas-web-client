import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Routes, Route } from "react-router-dom";
import { render, screen, fireEvent } from "../../../test/test-utils";
import ClubCrest from "./ClubCrest";
import CountryClubPage from "../pages/CountryClubPage";
import CRESTS from "../data/clubCrests.json";
import { COUNTRY_LEAGUES, clubSlug } from "../data/countryLeagues";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("club crests dataset", () => {
  it("has a downloaded file, license and Wikipedia source for every entry of a league club", () => {
    const leagueSlugs = Object.fromEntries(Object.entries(COUNTRY_LEAGUES).map(([iso, d]) => [iso, new Set(d.leagues.flatMap((l) => l.teams.map(([n]) => clubSlug(n))))]));
    let n = 0;
    for (const [iso, clubs] of Object.entries(CRESTS)) {
      for (const [slug, c] of Object.entries(clubs)) {
        n++;
        expect(leagueSlugs[iso]?.has(slug), `${iso}/${slug}`).toBe(true);
        expect(c.source).toMatch(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/wiki\/File:/);
        expect(c.license).toBeTruthy();
        expect(fs.existsSync(path.resolve(`public/crests/${iso.toLowerCase()}/${slug}.png`)), `${iso}/${slug}`).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(300);
  });
});

describe("ClubCrest", () => {
  it("renders the crest image when the club has one", () => {
    const { container } = render(<ClubCrest iso="EG" name="Al Ahly" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/crests/eg/al-ahly.png");
  });

  it("falls back to the federation crest, then the CAF logo, without a crest or when the image fails", () => {
    const { container: a } = render(<ClubCrest iso="EG" name="Unknown Town FC" />);
    expect(a.querySelector("img")).toHaveAttribute("src", "/crests/national/eg-men.png");
    expect(screen.queryByText("UT")).not.toBeInTheDocument();
    const { container: b } = render(<ClubCrest name="Nowhere FC" />);
    expect(b.querySelector("img").getAttribute("src")).toMatch(/caf\.png$/);
    const { container } = render(<ClubCrest iso="EG" name="Al Ahly" />);
    fireEvent.error(container.querySelector("img"));
    expect(container.querySelector("img")).toHaveAttribute("src", "/crests/national/eg-men.png");
  });
});

describe("CountryClubPage crest", () => {
  it("shows the club crest without linking to external sources", () => {
    const { container } = render(
      <Routes><Route path="/country/:slug/club/:club" element={<CountryClubPage />} /></Routes>,
      { route: "/country/egypt/club/al-ahly" },
    );
    expect(container.querySelector(".ch-id img")).toHaveAttribute("src", "/crests/eg/al-ahly.png");
    expect(screen.queryByText(/view file|fair use/)).not.toBeInTheDocument();
    expect(container.querySelector("a[href*='wikipedia.org']")).toBeNull();
  });
});
