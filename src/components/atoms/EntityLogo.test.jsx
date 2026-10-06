import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "../../test/test-utils";
import EntityLogo from "./EntityLogo";
import { leagueLogoUrl } from "../../features/country/data/leagueLogos";
import { academyLogoUrl } from "../../features/academies/data/academyLogos";

describe("EntityLogo", () => {
  it("renders the logo image", () => {
    const { container } = render(<EntityLogo src={leagueLogoUrl("gh-d1")} name="Ghana Premier League" />);
    expect(container.querySelector("img").getAttribute("src")).toMatch(/logos\/leagues\/gh-d1\.png$/);
  });

  it("falls back to the CAF logo, never initials", () => {
    const { container } = render(<EntityLogo src={null} name="Elite One" />);
    expect(container.querySelector("img").getAttribute("src")).toMatch(/logos\/competitions\/caf\.png$/);
    expect(screen.queryByText("EO")).not.toBeInTheDocument();
  });

  it("tries the fallback when the image fails, then the CAF logo", () => {
    const { container } = render(<EntityLogo src="/broken.png" fallback="/crests/national/eg-men.png" name="X" />);
    fireEvent.error(container.querySelector("img"));
    expect(container.querySelector("img").getAttribute("src")).toBe("/crests/national/eg-men.png");
    fireEvent.error(container.querySelector("img"));
    expect(container.querySelector("img").getAttribute("src")).toMatch(/caf\.png$/);
  });

  it("uses the league's and academy's own logo when there is one", () => {
    expect(leagueLogoUrl("ma-d1")).toContain("logos/leagues/ma-d1.png");
    expect(leagueLogoUrl("ml-d1")).toContain("logos/leagues/ml-d1.png"); // Wikipedia en portugués
    expect(academyLogoUrl("right-to-dream-academy", "GH")).toContain("logos/academies/right-to-dream-academy.png");
    expect(academyLogoUrl("generation-foot", "SN")).toContain("generation-foot.png"); // Wikipedia en francés
  });

  it("falls back to the country's national team crest, or its flag", () => {
    expect(leagueLogoUrl("cm-d1")).toContain("crests/national/cm-men.png");
    expect(leagueLogoUrl("gh-d2")).toContain("crests/national/gh-men.png");
    expect(academyLogoUrl("no-such-academy", "NG")).toContain("crests/national/ng-men.png");
    expect(academyLogoUrl("no-such-academy", "MG")).toContain("flags/mg.png");
    expect(leagueLogoUrl("not-a-league")).toBeNull();
  });
});
