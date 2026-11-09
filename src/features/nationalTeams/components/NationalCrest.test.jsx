import { describe, it, expect } from "vitest";
import { render } from "../../../test/test-utils";
import NationalCrest from "./NationalCrest";
import CRESTS from "../data/nationalCrests.json";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";

describe("NationalCrest", () => {
  it("has a crest for almost every men's national team", () => {
    expect(AFRICA_COUNTRY_LIST.filter((c) => CRESTS[c.iso]?.men).length).toBeGreaterThanOrEqual(50);
  });

  it("never uses a flag as a crest", () => {
    for (const v of Object.values(CRESTS)) for (const g of Object.values(v)) expect(g.file).not.toMatch(/^flag of /i);
  });

  it("renders the federation crest", () => {
    const { container } = render(<NationalCrest iso="NG" />);
    expect(container.querySelector("img").getAttribute("src")).toMatch(/crests\/national\/ng-men\.png$/);
  });

  it("women's team without its own crest uses the federation's", () => {
    const iso = Object.keys(CRESTS).find((k) => CRESTS[k].women?.shared);
    const { container } = render(<NationalCrest iso={iso} gender="women" />);
    expect(container.querySelector("img").getAttribute("src")).toMatch(new RegExp(`${iso.toLowerCase()}-men[.]png$`));
  });

  it("falls back to the flag when there is no crest", () => {
    const iso = AFRICA_COUNTRY_LIST.find((c) => !CRESTS[c.iso]?.men).iso;
    const { container } = render(<NationalCrest iso={iso} />);
    expect(container.querySelector("img").getAttribute("src")).toMatch(/flags/);
  });
});
