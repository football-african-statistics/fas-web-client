import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import LiveCompetitions from "./LiveCompetitions";

describe("LiveCompetitions", () => {
  it("renders the section heading", () => {
    render(<LiveCompetitions />);
    expect(screen.getByText("Live Competitions")).toBeInTheDocument();
  });

  it("renders each competition with its name and subtitle", () => {
    render(<LiveCompetitions />);
    expect(screen.getByText("AFCON 2025")).toBeInTheDocument();
    expect(screen.getByText("Morocco · Group Stage")).toBeInTheDocument();
    expect(screen.getByText("CAF Champions League")).toBeInTheDocument();
    expect(screen.getByText("NPFL Nigeria")).toBeInTheDocument();
  });
});
