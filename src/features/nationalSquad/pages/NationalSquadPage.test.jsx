import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import NationalSquadPage from "./NationalSquadPage";

describe("NationalSquadPage", () => {
  it("renders the hero title", () => {
    render(<NationalSquadPage />);
    expect(screen.getByText(/Cameroon — Indomitable Lions/)).toBeInTheDocument();
  });

  it("renders the full squad card", () => {
    render(<NationalSquadPage />);
    expect(screen.getByText("Full Squad — AFCON 2025")).toBeInTheDocument();
    expect(screen.getByText("André Onana")).toBeInTheDocument();
  });
});
