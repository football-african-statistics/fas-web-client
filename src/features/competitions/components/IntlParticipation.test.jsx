import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import CountryClubPage from "../../country/pages/CountryClubPage";
import NationalTeamPage from "../../nationalTeams/pages/NationalTeamPage";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("international competitions on team pages", () => {
  it("adds a Continental tab to clubs that played CAF competitions", async () => {
    render(<Routes><Route path="/country/:slug/club/:club" element={<CountryClubPage />} /></Routes>, { route: "/country/egypt/club/pyramids-fc?tab=continental" });
    expect(screen.getByRole("tab", { name: /Continental/, selected: true })).toBeInTheDocument();
    const link = (await screen.findAllByRole("link", { name: /CAF Champions League 2025-26/ }))[0];
    expect(link).toHaveAttribute("href", "/international/caf-cl?ed=2025");
    expect(document.querySelectorAll(".intl-match").length).toBeGreaterThan(4);
  });

  it("hides the tab for clubs without continental matches", () => {
    render(<Routes><Route path="/country/:slug/club/:club" element={<CountryClubPage />} /></Routes>, { route: "/country/egypt/club/ghazl-el-mahalla" });
    expect(screen.queryByRole("tab", { name: /Continental/ })).not.toBeInTheDocument();
  });

  it("lists a national team's competitions with its group", () => {
    render(<Routes><Route path="/national-teams/:iso" element={<NationalTeamPage />} /></Routes>, { route: "/national-teams/MA?tab=competitions" });
    expect(screen.getAllByRole("link", { name: /AFCON 2025/ })[0]).toHaveAttribute("href", "/international/afcon");
    expect(screen.getAllByText(/Champion/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Group A").length).toBeGreaterThan(0);
  });
});
