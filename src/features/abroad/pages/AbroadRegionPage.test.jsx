import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import AbroadRegionPage from "./AbroadRegionPage";

describe("AbroadRegionPage", () => {
  it("renders the not-found branch when no region param is present", () => {
    render(<AbroadRegionPage />);
    expect(screen.getByText(/Region not found/)).toBeInTheDocument();
  });

  it("renders the breadcrumb back to the abroad hub", () => {
    render(<AbroadRegionPage />);
    expect(screen.getByText(/African Players Abroad/)).toBeInTheDocument();
  });
});
