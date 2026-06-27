import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import ClubInternationalPage from "./ClubInternationalPage";

describe("ClubInternationalPage", () => {
  it("renders the page title", () => {
    render(<ClubInternationalPage />);
    expect(screen.getByText(/Club International Competitions/)).toBeInTheDocument();
  });

  it("renders the competition cards", () => {
    render(<ClubInternationalPage />);
    expect(screen.getByText(/CAF Champions League/)).toBeInTheDocument();
    expect(screen.getByText(/CAF Super Cup/)).toBeInTheDocument();
  });
});
