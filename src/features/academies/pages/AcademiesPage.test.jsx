import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AcademiesPage from "./AcademiesPage";

describe("AcademiesPage", () => {
  it("renders the academies hero and squad sections", () => {
    render(<AcademiesPage />);
    expect(screen.getByText("Football Academies")).toBeInTheDocument();
    expect(screen.getByText(/U19 Squad/)).toBeInTheDocument();
  });
});
