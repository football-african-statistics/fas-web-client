import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import CountryPage from "./CountryPage";

describe("CountryPage", () => {
  it("renders the country hero and stats", () => {
    render(<CountryPage />);
    expect(screen.getByText("Cameroon")).toBeInTheDocument();
    expect(screen.getByText("Elite One Clubs")).toBeInTheDocument();
  });
});
