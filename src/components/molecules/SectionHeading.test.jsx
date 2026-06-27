import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import SectionHeading from "./SectionHeading";

describe("SectionHeading", () => {
  it("renders the title", () => {
    render(<SectionHeading title="⚽ Men's Football" />);
    expect(screen.getByText("⚽ Men's Football")).toBeInTheDocument();
  });

  it("renders the subtitle and right slot", () => {
    render(<SectionHeading title="🟨 Referees" subtitle="CAF licensed officials" right={<span>62 Active</span>} />);
    expect(screen.getByText("CAF licensed officials")).toBeInTheDocument();
    expect(screen.getByText("62 Active")).toBeInTheDocument();
  });
});
