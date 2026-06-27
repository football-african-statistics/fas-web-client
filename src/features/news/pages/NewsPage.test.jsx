import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import NewsPage from "./NewsPage";

describe("NewsPage", () => {
  it("renders the hero title", () => {
    render(<NewsPage />);
    expect(screen.getByText(/African Football News/)).toBeInTheDocument();
  });

  it("renders the latest headlines section", () => {
    render(<NewsPage />);
    expect(screen.getByText("Latest Headlines")).toBeInTheDocument();
    expect(screen.getByText(/Cameroon name 26-man squad for AFCON 2025/)).toBeInTheDocument();
  });
});
