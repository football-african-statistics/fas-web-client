import { describe, expect, it } from "vitest";
import { render, screen } from "../../../test/test-utils";
import FeaturedCountriesStats from "./FeaturedCountriesStats";
import {
  FEATURED_COUNTRY_STATS,
  buildFeaturedCountryStats,
} from "../data/featuredCountriesStats";

// Values served by the backend CountryStats read model (topDivisionClubs).
const API_VALUES = {
  CM: 14,
  NG: 20,
  EG: 20,
  SN: 16,
  GH: 18,
  ZA: 16,
};

const EXPECTED = {
  CM: "14 clubs · Elite One · 5× AFCON",
  NG: "20 clubs · NPFL · 3× AFCON",
  EG: "20 clubs · EPL Egypt · 7× AFCON",
  SN: "16 clubs · Ligue 1 · AFCON 2021",
  GH: "18 clubs · Ghana PL · 4× AFCON",
  ZA: "16 clubs · PSL · AFCON 1996",
};

describe("FeaturedCountriesStats", () => {
  it.each(Object.entries(EXPECTED))(
    "renders API top-division clubs, league and AFCON honours for %s",
    (iso, text) => {
      const stats = buildFeaturedCountryStats({
        iso,
        topDivisionClubs: API_VALUES[iso],
      });
      render(<FeaturedCountriesStats stats={stats} />);
      expect(screen.getByText(text)).toBeInTheDocument();
    },
  );

  it("uses the value supplied by the API instead of a local JSON", () => {
    expect(FEATURED_COUNTRY_STATS.CM).toEqual({ league: "Elite One" });
    expect(
      buildFeaturedCountryStats({ iso: "CM", topDivisionClubs: 14 }),
    ).toMatchObject({
      clubs: 14,
      league: "Elite One",
      afconTitles: 5,
      afconLastTitleYear: 2017,
    });
  });

  it("accepts an explicit backend club count when available", () => {
    const stats = buildFeaturedCountryStats({ iso: "CM" }, { clubs: 53 });
    render(<FeaturedCountriesStats stats={stats} />);
    expect(screen.getByText("53 clubs · Elite One · 5× AFCON")).toBeInTheDocument();
  });

  it("supports a real competition override", () => {
    const stats = buildFeaturedCountryStats(
      { iso: "CM", topDivisionClubs: 14 },
      { league: "MTN Elite One" },
    );
    render(<FeaturedCountriesStats stats={stats} />);
    expect(screen.getByText("14 clubs · MTN Elite One · 5× AFCON")).toBeInTheDocument();
  });
});