import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Layout from "./Layout";

describe("Layout", () => {
  it("renders the children inside the main region", () => {
    render(<Layout><p>Page content</p></Layout>);
    const main = screen.getByRole("main");
    expect(main).toHaveTextContent("Page content");
  });

  it("renders the new navigation (5 sections) and footer by default", () => {
    render(<Layout><p>body</p></Layout>, { route: "/news" });
    expect(document.querySelectorAll(".nav-items > .nav-item")).toHaveLength(5);
    expect(screen.getByText("News", { selector: ".subnav-label" })).toBeInTheDocument();
    expect(screen.getByText(/Football African Statistics/i)).toBeInTheDocument();
  });

  it("can switch back to the previous navigation (legacy)", () => {
    render(<Layout nav="legacy"><p>body</p></Layout>);
    expect(screen.getByText("Explore")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Terms/ }).length).toBeGreaterThan(1); // barra y pie anteriores
  });

  it("can hide the section nav", () => {
    render(<Layout showSubNav={false}><p>body</p></Layout>, { route: "/news" });
    expect(document.querySelector(".subnav")).toBeNull();
  });
});
