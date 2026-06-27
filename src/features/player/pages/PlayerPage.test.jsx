import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import PlayerPage from "./PlayerPage";

describe("PlayerPage", () => {
  it("renders the player profile sections", () => {
    render(<PlayerPage />);
    expect(screen.getByText("Player Profile")).toBeInTheDocument();
    expect(screen.getByText(/Match Log/)).toBeInTheDocument();
  });
});
