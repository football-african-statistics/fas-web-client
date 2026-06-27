import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashInfoRow from "./DashInfoRow";

describe("DashInfoRow", () => {
  it("renders the label and value", () => {
    render(<DashInfoRow label="Plan">€25/yr</DashInfoRow>);
    expect(screen.getByText("Plan")).toBeInTheDocument();
    expect(screen.getByText("€25/yr")).toBeInTheDocument();
  });

  it("uses the design-system info-row classes", () => {
    render(<DashInfoRow label="Status">Active</DashInfoRow>);
    expect(screen.getByText("Status")).toHaveClass("ik");
    expect(screen.getByText("Active")).toHaveClass("iv");
  });

  it("accepts node values such as a badge", () => {
    render(<DashInfoRow label="Tier"><span data-testid="b">badge</span></DashInfoRow>);
    expect(screen.getByTestId("b")).toBeInTheDocument();
  });
});
