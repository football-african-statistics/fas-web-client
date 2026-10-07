import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within } from "../../../test/test-utils";
import CountryClubPage from "./CountryClubPage";
import IDENTITY from "../data/clubIdentity.json";
import { colorKey, mockProfile, formatEuros, squadValueOf } from "../data/clubProfile";
import { toPlayer } from "../hooks/useCountrySquads";
import egypt from "../data/squads/eg.json";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderClub = (route) => render(<Routes><Route path="/country/:slug/club/:club" element={<CountryClubPage />} /></Routes>, { route });

describe("club identity dataset", () => {
  it("has clean values", () => {
    const all = Object.values(IDENTITY).flatMap(Object.values);
    expect(all.length).toBeGreaterThan(500);
    for (const r of all) {
      for (const k of ["fullName", "nickname", "president", "stadium"]) if (r[k]) expect(r[k], k).not.toMatch(/[{}[\]|=]/);
      if (r.founded) expect(Number(r.founded)).toBeGreaterThan(1850);
      if (r.website) expect(r.website).toMatch(/^https?:\/\//);
      if (r.age) { expect(r.age.n).toBeGreaterThanOrEqual(5); expect(r.age.avg).toBeGreaterThan(18); expect(r.age.avg).toBeLessThan(36); }
    }
  });

  it("names kit colours and builds deterministic sample values", () => {
    expect(colorKey("#CC0000")).toBe("red");
    expect(colorKey("#FFFFFF")).toBe("white");
    expect(colorKey("#000000")).toBe("black");
    expect(mockProfile("Al Ahly", { city: "Cairo", country: "Egypt" })).toEqual(mockProfile("Al Ahly", { city: "Cairo", country: "Egypt" }));
    expect(mockProfile("Al Ahly", {}).website).toMatch(/\.example$/);
    expect(formatEuros(5_100_000)).toBe("€5.1M");
  });
});

describe("CountryClubPage club details and identity", () => {
  it("shows the club details, its coaching staff, and the squad and competition figures in their tabs", async () => {
    const id = IDENTITY.EG["al-ahly"];
    let view = renderClub("/country/egypt/club/al-ahly");
    const details = screen.getByText("Club Details").closest(".card");
    expect(details).toHaveTextContent(id.fullName);
    expect(details).toHaveTextContent(id.president);
    expect(details).toHaveTextContent(id.founded);
    expect(details).toHaveTextContent(id.stadium);
    expect(details).toHaveTextContent("Red / White");
    expect(within(details).getByText(id.website.replace(/^https?:\/\/(www\.)?/, "")).closest("a")).toHaveAttribute("href", id.website);
    expect(details).toHaveTextContent("Cairo, Egypt");
    // Contacto generado: dominio reservado .example y teléfono con ceros, sin enlaces.
    expect(details).toHaveTextContent("info@alahly.example");
    expect(details).toHaveTextContent("+20 000 000 000");
    expect(details.querySelector("a[href^='mailto:'], a[href^='tel:']")).toBeNull();
    expect(details.querySelector(".demo-mark")).toBeNull();
    expect(screen.queryByText("Coaching staff", { selector: ".card-title" })).not.toBeInTheDocument();
    expect(screen.queryByText("Stadium & identity")).not.toBeInTheDocument();
    view.unmount();

    view = renderClub("/country/egypt/club/al-ahly?tab=staff");
    await screen.findAllByText(egypt["Al Ahly"].coach);
    const staff = screen.getByText("Coaching staff").closest(".card");
    expect(staff).toHaveTextContent(egypt["Al Ahly"].coach);
    for (const role of ["Assistant coach", "Fitness coach", "Goalkeeping coach", "Physiotherapist", "Kit manager", "Groundsman"]) expect(staff).toHaveTextContent(role);
    expect(screen.queryByText("Club Details")).not.toBeInTheDocument();
    view.unmount();

    view = renderClub("/country/egypt/club/al-ahly?tab=squad");
    await screen.findByText("Goalkeepers");
    const squad = screen.getByText("Squad", { selector: ".card-title" }).closest(".card");
    expect(squad).toHaveTextContent(String(id.age.avg));
    expect(squad).toHaveTextContent(formatEuros(squadValueOf("EG", "Al Ahly", egypt["Al Ahly"].squad.map(toPlayer))));
    view.unmount();

    renderClub("/country/egypt/club/al-ahly?tab=league");
    expect(screen.getByText("Competition", { selector: ".card-title" }).closest(".card")).toHaveTextContent("Egyptian Football Association");
  });
});
