import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import FaqPage from "./FaqPage";

describe("FaqPage", () => {
  it("renders a FAQ question", () => {
    render(<FaqPage />);
    expect(screen.getByText(/What is the FAS Platform/)).toBeInTheDocument();
  });

  it("renders the Platform & Data section heading", () => {
    render(<FaqPage />);
    expect(screen.getByText(/Platform & Data/)).toBeInTheDocument();
  });
});
