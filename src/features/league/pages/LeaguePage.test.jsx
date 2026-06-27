import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import LeaguePage from "./LeaguePage";

describe("LeaguePage", () => {
  it("renders the league header and side panels", () => {
    render(<LeaguePage />);
    expect(screen.getByText("MTN Elite One — 2024/25")).toBeInTheDocument();
    expect(screen.getByText(/Top Scorers/)).toBeInTheDocument();
  });
});
