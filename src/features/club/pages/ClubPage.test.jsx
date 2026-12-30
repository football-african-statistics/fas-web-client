import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import ClubPage from "./ClubPage";

describe("ClubPage", () => {
  it("shows a not-found message when a requested club is not in the API (no demo club)", async () => {
    render(<ClubPage />, { route: "/club?team=demo" });
    expect(await screen.findByText(/Club not found/i)).toBeInTheDocument();
    expect(screen.queryByText("Canon Yaoundé")).not.toBeInTheDocument();
  });

  it("shows the clubs directory with the clubs of each country", () => {
    render(<ClubPage />, { route: "/club" });
    expect(screen.getByText(/Clubs by country/)).toBeInTheDocument();
    // Sin listado aparte de la API: los clubes de la API están dentro de su país.
    expect(screen.queryByText(/No clubs on FAS yet/)).not.toBeInTheDocument();
  });

  it("lists a country's clubs by league, linked to each club", async () => {
    render(<ClubPage />, { route: "/club?country=EG" });
    expect(screen.getByText(/Clubs · Egypt/)).toBeInTheDocument();
    expect(screen.getByText("Egyptian Premier League").closest("a")).toHaveAttribute("href", "/country/egypt/league/eg-d1");
    expect(screen.getByText("Zamalek").closest("a")).toHaveAttribute("href", "/country/egypt/club/zamalek");
  });
});
