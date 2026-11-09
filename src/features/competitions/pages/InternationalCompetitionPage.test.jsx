import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within } from "../../../test/test-utils";
import InternationalCompetitionPage from "./InternationalCompetitionPage";
import { intlCompetition, participationOf, pickEdition, INTL_CODES, teamPath } from "../data/international";

const renderComp = (route) => render(<Routes><Route path="/international/:code" element={<InternationalCompetitionPage />} /></Routes>, { route });

describe("international competitions data", () => {
  it("builds every competition with editions, rounds and linked teams", () => {
    for (const code of INTL_CODES) {
      const c = intlCompetition(code);
      expect(c.editions.length, code).toBeGreaterThan(0);
      for (const e of c.editions) {
        expect(e.rounds.length).toBeGreaterThan(0);
        // Ningún partido aplazado duplicado: cada cruce de la fase de grupos aparece una vez.
        const keys = e.rounds.filter((r) => r.id === "group-stage").flatMap((r) => r.matches.map((m) => `${m.home.id}-${m.away.id}`));
        expect(new Set(keys).size).toBe(keys.length);
      }
      if (c.kind === "national") expect(c.editions[0].teams.every((t) => t.iso), code).toBe(true);
    }
  });

  it("derives the champions from the finals", () => {
    expect(pickEdition(intlCompetition("afcon")).champion.iso).toBe("MA");
    expect(pickEdition(intlCompetition("chan")).champion.iso).toBe("MA");
    const cl = intlCompetition("caf-cl").editions.find((e) => e.season === 2025);
    expect(cl.champion.club).toBe("Mamelodi Sundowns");
    expect(cl.final.legs).toHaveLength(2);
    expect(intlCompetition("wc-qualifiers").editions[0].champion).toBeNull();
  });

  it("links clubs and national teams to their FAS pages", () => {
    expect(teamPath({ iso: "SN" })).toBe("/national-teams/SN");
    expect(teamPath({ iso: "NG" }, "women")).toBe("/national-teams/NG?gender=women");
    expect(teamPath({ club: "Al-Hilal", clubIso: "SD" })).toBe("/country/sudan/club/al-hilal");
    expect(teamPath({ name: "Unknown FC" })).toBeNull();
  });

  it("lists a team's participation with its group and matches", () => {
    const ma = participationOf("MA", { kind: "national" });
    const afcon = ma.find((p) => p.comp.code === "afcon");
    expect(afcon.reached).toBe("champion");
    expect(afcon.row.rank).toBe(1);
    expect(afcon.matches.at(-1).round).toBe("final");
    expect(participationOf("MA", { kind: "national", gender: "women" }).every((p) => p.comp.code === "wafcon")).toBe(true);
  });
});

describe("InternationalCompetitionPage", () => {
  it("shows the header with the champion and the overview", () => {
    renderComp("/international/afcon");
    expect(screen.getByText("AFCON 2025", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.getByText("Morocco", { selector: ".ch-pitch a" })).toBeInTheDocument();
    expect(screen.getByText(/Latest results/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Groups/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Knockout/ })).toBeInTheDocument();
  });

  it("shows group tables with crests linked to the national teams", () => {
    renderComp("/international/afcon?tab=groups");
    const groupA = screen.getByText("Group A").closest(".card");
    expect(within(groupA).getAllByRole("row")).toHaveLength(5);
    expect(within(groupA).getByRole("link", { name: "Morocco" })).toHaveAttribute("href", "/national-teams/MA");
  });

  it("filters the matches by round", () => {
    renderComp("/international/afcon?tab=matches&round=final");
    expect(screen.getByRole("tab", { name: /Final/, selected: true })).toBeInTheDocument();
    expect(document.querySelectorAll(".intl-match")).toHaveLength(1);
  });

  it("switches between club editions and links the clubs", () => {
    renderComp("/international/caf-cl?ed=2025&tab=teams");
    expect(screen.getByRole("tab", { name: "2025-26", selected: true })).toBeInTheDocument();
    expect(screen.getByText("Mamelodi Sundowns", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", expect.stringContaining("/country/south-africa/club/"));
  });

  it("renders the women's competition with women's national team links", () => {
    renderComp("/international/wafcon?tab=groups");
    const link = screen.getAllByRole("link").find((a) => a.getAttribute("href")?.startsWith("/national-teams/"));
    expect(link.getAttribute("href")).toMatch(/\?gender=women$/);
  });

  it("handles unknown competitions", () => {
    renderComp("/international/nope");
    expect(screen.getByText("Competition not found.")).toBeInTheDocument();
  });
});
