import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import PlanCard from "./PlanCard";

const features = [
  { mark: "✓", label: "Tables & Standings" },
  { mark: "✗", label: "Players", note: "(no contact)" },
  { mark: "★", label: "Corners & Cards data" },
];

const baseProps = {
  title: "🏟 Clubs",
  subtitle: "Professional football clubs",
  price: "€500",
  features,
  button: { label: "Subscribe — Clubs", variant: "g" },
};

describe("PlanCard", () => {
  it("renders the plan title, subtitle and price", () => {
    render(<PlanCard {...baseProps} />);
    expect(screen.getByText("🏟 Clubs")).toBeInTheDocument();
    expect(screen.getByText("Professional football clubs")).toBeInTheDocument();
    expect(screen.getByText("€500")).toBeInTheDocument();
  });

  it("renders all features and the subscribe button", () => {
    render(<PlanCard {...baseProps} />);
    expect(screen.getByText("Tables & Standings")).toBeInTheDocument();
    expect(screen.getByText("Players")).toBeInTheDocument();
    expect(screen.getByText("Corners & Cards data")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subscribe — Clubs" })).toBeInTheDocument();
  });

  it("renders an optional note slot", () => {
    render(<PlanCard {...baseProps} note={<div>extra note</div>} />);
    expect(screen.getByText("extra note")).toBeInTheDocument();
  });
});
