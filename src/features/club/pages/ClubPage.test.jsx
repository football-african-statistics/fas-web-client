import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import ClubPage from "./ClubPage";

describe("ClubPage", () => {
  it("renders the demo club profile when a club is requested and the API has no teams", () => {
    render(<ClubPage />, { route: "/club?team=demo" });
    expect(screen.getByText("Canon Yaoundé")).toBeInTheDocument();
    expect(screen.getByText("Club Details")).toBeInTheDocument();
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
