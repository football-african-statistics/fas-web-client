import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../test/test-utils";
import Layout from "./Layout";

describe("Layout", () => {
  it("renders the children inside the main region", () => {
    render(<Layout><p>Page content</p></Layout>);
    const main = screen.getByRole("main");
    expect(main).toHaveTextContent("Page content");
  });

  it("renders the new navigation (4 sections and 5 direct buttons) and footer by default", () => {
    render(<Layout><p>body</p></Layout>, { route: "/news" });
    expect(document.querySelectorAll(".nav-items > .nav-item")).toHaveLength(9);
    expect(screen.getByText(/Football African Statistics/i)).toBeInTheDocument();
  });

  it("shows breadcrumbs instead of the section nav", () => {
    render(<Layout><p>body</p></Layout>, { route: "/news" });
    expect(document.querySelector(".subnav")).toBeNull();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent(/Home.*News/);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  });

  it("has a back button that goes up one level when the page was opened directly", async () => {
    const user = userEvent.setup();
    render(<Layout><p>body</p></Layout>, { route: "/country/egypt/club/al-ahly" });
    await user.click(screen.getByRole("button", { name: /Back/ }));
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(/Egyptian Premier League$/);
  });

  it("shows no breadcrumbs on the home page", () => {
    render(<Layout><p>body</p></Layout>, { route: "/" });
    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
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
