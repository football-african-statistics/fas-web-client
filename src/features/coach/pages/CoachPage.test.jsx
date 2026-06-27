import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import CoachPage from "./CoachPage";

describe("CoachPage", () => {
  it("renders the coach hero and career sections", () => {
    render(<CoachPage />);
    // "Marc Brys" appears in both the hero and the profile list, so assert the
    // unique hero subtitle and the career section title instead.
    expect(screen.getByText("Coaching Career")).toBeInTheDocument();
    expect(screen.getByText("Head Coach · Cameroon National Team")).toBeInTheDocument();
    expect(screen.getAllByText("Marc Brys").length).toBeGreaterThan(0);
  });
});
