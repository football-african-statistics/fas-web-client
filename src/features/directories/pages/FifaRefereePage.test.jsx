import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import FifaRefereePage from "./FifaRefereePage";
import RefereesDirectoryPage from "./RefereesDirectoryPage";
import FIFA from "../data/fifaReferees.json";
import { refereeProfile, refereePath, displayName } from "../data/refereeProfile";

const renderAt = (route) => render(
  <Routes>
    <Route path="/referees" element={<RefereesDirectoryPage />} />
    <Route path="/referees/fifa/:iso/:slug" element={<FifaRefereePage />} />
  </Routes>,
  { route },
);

describe("referee profiles", () => {
  it("are consistent with the FIFA list and differ between officials", () => {
    const profiles = FIFA.NG.officials.map(([name, roles, since, gender]) => refereeProfile("NG", { name, roles, since, gender }));
    profiles.forEach((p) => {
      expect(p.since - p.born).toBeGreaterThanOrEqual(25);
      if (p.roles[0] !== "referee") expect(p.season.yellow).toBeNull();
    });
    expect(new Set(profiles.map((p) => `${p.born}|${p.season.matches}|${p.competitions.join()}`)).size).toBe(profiles.length);
    expect(displayName("ABDULLAHI Abubakar")).toBe("Abubakar Abdullahi");
  });
});

describe("FifaRefereePage", () => {
  it("shows the official's real FIFA data, season, competitions and latest matches", () => {
    const [name, , since] = FIFA.NG.officials[0];
    const view = renderAt(refereePath("NG", name));
    expect(screen.getAllByText(displayName(name)).length).toBeGreaterThan(0);
    expect(screen.getByText(`FIFA international since ${since}`)).toBeInTheDocument();
    expect(document.querySelector(".ch-hero")).toHaveTextContent("Matches");
    expect(screen.getByText(/Referee profile/)).toBeInTheDocument();
    view.unmount();
    renderAt(`${refereePath("NG", name)}?tab=matches`);
    expect(screen.getByText("Latest matches").closest(".card").querySelectorAll("tbody tr").length).toBe(5);
  });

  it("is linked from the FIFA list", () => {
    renderAt("/referees?country=NG");
    const [name] = FIFA.NG.officials[0];
    expect(screen.getByText(name).closest("a")).toHaveAttribute("href", refereePath("NG", name));
  });
});
