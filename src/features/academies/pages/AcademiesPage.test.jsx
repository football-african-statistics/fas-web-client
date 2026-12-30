import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent, within } from "../../../test/test-utils";
import AcademiesPage from "./AcademiesPage";
import AcademyDetailPage from "./AcademyDetailPage";
import { ACADEMIES, genderOf } from "../data/academies";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/academies" element={<AcademiesPage />} />
    <Route path="/academies/:id" element={<AcademyDetailPage />} />
  </Routes>,
  { route },
);

describe("academies dataset", () => {
  it("only includes real academies with unique ids and names", () => {
    expect(ACADEMIES.length).toBeGreaterThan(0);
    ACADEMIES.forEach((a) => expect(a.wiki ?? a.source, a.name).toBeTruthy());
    expect(new Set(ACADEMIES.map((a) => a.id)).size).toBe(ACADEMIES.length);
    expect(new Set(ACADEMIES.map((a) => a.name)).size).toBe(ACADEMIES.length);
  });
});

describe("AcademiesPage (directory)", () => {
  it("lists the academies of a country and has no demo data label", () => {
    renderAt("/academies?country=NG");
    expect(screen.getByText("Football Academies")).toBeInTheDocument();
    expect(screen.queryByText("Demo data")).not.toBeInTheDocument();
    ACADEMIES.filter((a) => a.iso === "NG").forEach((a) => expect(screen.getByText(a.name)).toBeInTheDocument());
  });

  it("filters by country, gender and search term", async () => {
    const user = userEvent.setup();
    renderAt("/academies?country=GH");
    expect(screen.getByText("Right to Dream Academy")).toBeInTheDocument();
    expect(screen.queryByText("Génération Foot")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Gender"), "F");
    const girls = ACADEMIES.filter((a) => a.iso === "GH" && genderOf(a) === "F");
    girls.forEach((a) => expect(screen.getByText(a.name)).toBeInTheDocument());
    if (genderOf(ACADEMIES.find((a) => a.id === "right-to-dream-academy")) !== "F") expect(screen.queryByText("Right to Dream Academy")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Gender"), "");
    await user.type(screen.getByLabelText("Search academies"), "dakar");
    expect(screen.queryByText("Right to Dream Academy")).not.toBeInTheDocument();
  });

  it("shows an empty state in countries without academies (no generated data)", () => {
    renderAt("/academies?country=ER");
    expect(ACADEMIES.filter((a) => a.iso === "ER")).toHaveLength(0);
    expect(document.querySelectorAll(".crest-tile").length).toBe(0);
  });

  it("opens the academy page from its card", async () => {
    const user = userEvent.setup();
    renderAt("/academies?country=SN");
    await user.click(screen.getByText("Génération Foot", { selector: ".ct-name" }));
    expect(screen.getByText("Génération Foot", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.queryByText(/view source/)).not.toBeInTheDocument();
  });
});

describe("AcademyDetailPage", () => {
  it("shows the real details, gender and more academies of the country", () => {
    const a = ACADEMIES.find((x) => x.id === "right-to-dream-academy");
    renderAt(`/academies/${a.id}`);
    const card = screen.getByText("Academy details").closest(".card");
    expect(within(card).getByText("Ghana").closest("a")).toHaveAttribute("href", "/country/ghana");
    expect(card).toHaveTextContent(String(a.founded));
    expect(card).toHaveTextContent(a.founder);
    expect(screen.getByRole("tab", { name: /More in country/ })).toBeInTheDocument();
  });

  it("lists the other academies of the country as a mosaic in their own tab", () => {
    renderAt("/academies/right-to-dream-academy?tab=country");
    const card = screen.getByText(/More academies in Ghana/).closest(".card");
    const others = ACADEMIES.filter((x) => x.iso === "GH" && x.id !== "right-to-dream-academy");
    expect(card.querySelectorAll(".crest-tile")).toHaveLength(others.length);
  });

  it("shows its divisions and age groups", () => {
    const a = ACADEMIES.find((x) => x.ageGroups.length && x.leagues.length);
    renderAt(`/academies/${a.id}`);
    const card = screen.getByText("Divisions & age groups").closest(".card");
    a.leagues.forEach((l) => expect(card).toHaveTextContent(l));
    a.ageGroups.forEach((n) => expect(within(card).getByText(`U${n}`)).toBeInTheDocument());
  });

  it("links the academy to its senior team in the national league", () => {
    const a = ACADEMIES.find((x) => x.club && x.squad.length);
    // La plantilla real es la de la categoría más alta (o la única si no publica categorías).
    renderAt(`/academies/${a.id}?tab=squad${a.ageGroups.length ? `&cat=U${Math.max(...a.ageGroups)}` : ""}`);
    expect(screen.getAllByRole("link", { name: new RegExp(a.club.clubName) })[0]).toHaveAttribute("href", expect.stringContaining(`/club/${a.club.club}`));
    const squad = screen.getByText("Current squad", { selector: ".card-title" }).closest(".card");
    expect(squad.querySelectorAll(".player-tile")).toHaveLength(a.squad.length);
  });

  it("does not generate squads or sample websites when the source has no data", async () => {
    const a = ACADEMIES.find((x) => !x.squad.length) ?? ACADEMIES[0];
    const view = renderAt(`/academies/${a.id}?tab=squad`);
    const card = screen.queryByText("Current squad", { selector: ".card-title" })?.closest(".card");
    if (card) expect(card.querySelectorAll(".player-tile").length).toBeLessThanOrEqual(a.squad.length);
    view.unmount();
    renderAt(`/academies/${a.id}`);
    const details = screen.getByText("Academy details").closest(".card");
    expect(details.querySelector("a[href*='.example']")).toBeNull();
  });

  it("says when the academy does not exist", async () => {
    renderAt("/academies/nope");
    expect(await screen.findByText("Academy not found.")).toBeInTheDocument();
  });
});

describe("Academy squads by age group", () => {
  it("opens an age group's squad from the categories tab", () => {
    const a = ACADEMIES.find((x) => x.ageGroups.length >= 2);
    renderAt(`/academies/${a.id}?tab=categories`);
    const tile = screen.getByText(`U${a.ageGroups[0]}`, { selector: ".ct-name" }).closest("a");
    expect(tile.getAttribute("href")).toContain(`tab=squad&cat=U${a.ageGroups[0]}`);
  });
});
