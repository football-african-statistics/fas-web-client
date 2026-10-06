import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import InternationalCompetitionsPage from "./InternationalCompetitionsPage";

describe("InternationalCompetitionsPage", () => {
  it("renders the page title", () => {
    render(<InternationalCompetitionsPage />);
    expect(screen.getByText("International Competitions")).toBeInTheDocument();
  });

  it("shows national team and club competitions as tiles linked to their pages", () => {
    render(<InternationalCompetitionsPage />);
    expect(screen.getByText("AFCON", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", "/international/afcon");
    expect(screen.getByRole("link", { name: /WAFCON/ })).toHaveAttribute("href", "/international/wafcon");
    expect(screen.getByRole("link", { name: /CAF Champions League/ })).toHaveAttribute("href", "/international/caf-cl");
  });

  it("lists the latest champions with links", () => {
    render(<InternationalCompetitionsPage />);
    const table = screen.getByText(/Latest champions/).closest(".card");
    expect(table).toHaveTextContent("Morocco");
    expect(table).toHaveTextContent("Mamelodi Sundowns");
  });
});
