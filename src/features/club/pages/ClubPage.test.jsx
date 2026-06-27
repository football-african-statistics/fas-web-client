import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import ClubPage from "./ClubPage";

describe("ClubPage", () => {
  it("renders the club hero and details", () => {
    render(<ClubPage />);
    expect(screen.getByText("Canon Yaoundé")).toBeInTheDocument();
    expect(screen.getByText("Club Details")).toBeInTheDocument();
  });
});
