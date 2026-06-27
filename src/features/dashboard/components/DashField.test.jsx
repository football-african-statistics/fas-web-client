import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashField from "./DashField";

describe("DashField", () => {
  it("renders the label and child control", () => {
    render(<DashField label="Country name"><input aria-label="country" /></DashField>);
    expect(screen.getByText("Country name")).toBeInTheDocument();
    expect(screen.getByLabelText("country")).toBeInTheDocument();
  });

  it("shows an error message when provided", () => {
    render(<DashField label="Name" error="Name is required"><input /></DashField>);
    expect(screen.getByText("Name is required")).toBeInTheDocument();
  });

  it("omits the error node when there is no error", () => {
    render(<DashField label="Name"><input /></DashField>);
    expect(screen.queryByText(/required/)).not.toBeInTheDocument();
  });
});
