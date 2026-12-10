import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent, chName } from "../../../test/test-utils";
import ClubCoachPage from "./ClubCoachPage";
import CoachesDirectoryPage from "./CoachesDirectoryPage";
import COACHES from "../data/clubCoaches.json";
import { coachProfile, coachOf, coachPath } from "../data/coachProfile";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/coaches" element={<CoachesDirectoryPage />} />
    <Route path="/coaches/:iso/:club" element={<ClubCoachPage />} />
  </Routes>,
  { route },
);

describe("coach profiles", () => {
  it("keep the real data and generate different sample data for each coach", () => {
    const ammouta = coachProfile("EG", coachOf("EG", "al-ahly"));
    expect(ammouta.born).toBe(COACHES.EG["al-ahly"].born);
    expect(ammouta.nationality).toBe("Morocco");
    expect(ammouta.mock).not.toContain("born");
    const generated = Object.entries(COACHES.KE).map(([club]) => coachProfile("KE", coachOf("KE", club)));
    expect(new Set(generated.map((p) => `${p.born}|${p.licence}|${p.formation}|${p.appointed}`)).size).toBeGreaterThan(generated.length / 2);
    generated.forEach((p) => expect(p.coached.at(-1)[2]).toBeNull());
  });
});

describe("ClubCoachPage", () => {
  it("shows the coach's profile, current club and careers", async () => {
    let view = renderAt("/coaches/eg/al-ahly");
    expect(screen.getByText(chName("Hussein Ammouta"))).toBeInTheDocument();
    const profile = screen.getByText("Profile").closest(".card");
    expect(profile).toHaveTextContent("Morocco");
    expect(profile).toHaveTextContent("Khemisset");
    const club = screen.getByText("Current club").closest(".card");
    expect(within(club).getAllByRole("link")[0]).toHaveAttribute("href", "/country/egypt/club/al-ahly");
    expect(await screen.findByText(/Coach stats/)).toBeInTheDocument();
    view.unmount();
    view = renderAt("/coaches/eg/al-ahly?tab=career");
    const career = screen.getByText("Coaching career").closest(".card");
    COACHES.EG["al-ahly"].coached.forEach(([c]) => expect(career).toHaveTextContent(c));
    const playing = screen.getByText("Playing career").closest(".card");
    COACHES.EG["al-ahly"].played.forEach(([c]) => expect(playing).toHaveTextContent(c));
    view.unmount();
    renderAt("/coaches/eg/al-ahly?tab=matches");
    const table = (await screen.findByText(/Matches/, { selector: ".card-title" })).closest(".card");
    const shell = table.closest(".matches-table-shell");
    const rows = [...table.querySelectorAll("tbody tr.fm-row")];
    expect(rows.length).toBeGreaterThan(0);
    expect(within(rows[0]).getByRole("link", { name: "Watch match video" }).getAttribute("href")).toMatch(/\/club\/al-ahly\/match\/[^/]+#video$/);
    // Acordeón: sistemas y estadísticas del partido
    const user = userEvent.setup();
    const toggle = within(rows[0]).getAllByRole("button")[0];
    await user.click(toggle);
    const panel = table.querySelector(`#${toggle.getAttribute("aria-controls")}`);
    expect(within(panel).getByText("Systems (us / them)")).toBeInTheDocument();
    // Filtro de "Más filtros": portería a cero
    await user.click(within(shell).getByRole("button", { name: /More filters/ }));
    await user.selectOptions(within(shell).getByLabelText("Clean sheet"), "yes");
    for (const r of table.querySelectorAll("tbody tr.fm-row")) expect(r.cells[5].textContent).toBe("0");
  });

  it("links each coach from the directory to their page", async () => {
    renderAt("/coaches?country=EG");
    expect((await screen.findByText("Hussein Ammouta")).closest("a")).toHaveAttribute("href", coachPath("EG", "Al Ahly"));
  });

  it("says when the coach does not exist", () => {
    renderAt("/coaches/eg/nope");
    expect(screen.getByText("Coach not found.")).toBeInTheDocument();
  });
});
