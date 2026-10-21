import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import InternationalCompetitionsPage from "./InternationalCompetitionsPage";

describe("InternationalCompetitionsPage", () => {
  it("opens on national teams, with a title that matches the tab and no 'All' tab", () => {
    render(<InternationalCompetitionsPage />);
    expect(screen.getByText("National team international competitions")).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((x) => x.textContent)).toEqual(["National teams", "Clubs"]);
    expect(screen.getByRole("tab", { name: "National teams" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the national team competitions as tiles linked to their pages, and their champions", () => {
    render(<InternationalCompetitionsPage />);
    expect(screen.getByText("AFCON", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", "/international/afcon");
    expect(screen.getByRole("link", { name: /WAFCON/ })).toHaveAttribute("href", "/international/wafcon");
    expect(screen.queryByRole("link", { name: /CAF Champions League/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Latest champions/).closest(".card")).toHaveTextContent("Morocco");
  });

  it("shows the club competitions and their champions on the Clubs tab", () => {
    render(<InternationalCompetitionsPage />, { route: "/international?kind=club" });
    expect(screen.getByText("Club international competitions")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CAF Champions League/ })).toHaveAttribute("href", "/international/caf-cl");
    expect(screen.queryByText("AFCON", { selector: ".ct-name" })).not.toBeInTheDocument();
    expect(screen.getByText(/Latest champions/).closest(".card")).toHaveTextContent("Mamelodi Sundowns");
  });

  it("groups the club competitions into men's and women's, with the CAF Women's Champions League", () => {
    render(<InternationalCompetitionsPage />, { route: "/international?kind=club" });
    expect([...document.querySelectorAll("section > .ch-lbl")].map((x) => x.textContent)).toEqual(["Men", "Women"]);
    expect(screen.getByRole("link", { name: /CAF Women's Champions League/ })).toHaveAttribute("href", "/international/caf-wcl");
  });
});

describe("CAF Women's Champions League (Wikipedia)", () => {
  it("has one-year editions from 2021, with their real champions", async () => {
    const { intlCompetition } = await import("../data/international");
    const c = intlCompetition("caf-wcl");
    expect(c.gender).toBe("women");
    const champ = Object.fromEntries(c.editions.map((e) => [e.label, e.champion?.name]));
    expect(champ).toMatchObject({ 2021: "Mamelodi Sundowns", 2022: "AS FAR", 2023: "Mamelodi Sundowns", 2024: "TP Mazembe", 2025: "AS FAR" });
    const e2025 = c.editions.find((e) => e.label === "2025");
    expect(e2025.groups).toHaveLength(2);
    expect(e2025.total).toBe(16);
  });
});
