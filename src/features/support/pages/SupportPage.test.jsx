import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import SupportPage from "./SupportPage";

describe("SupportPage", () => {
  it("renders the Help Center heading", () => {
    render(<SupportPage />);
    expect(screen.getByText(/Help Center/)).toBeInTheDocument();
  });

  it("renders the Contact Us card title", () => {
    render(<SupportPage />);
    expect(screen.getByText(/Contact Us/)).toBeInTheDocument();
  });
});
