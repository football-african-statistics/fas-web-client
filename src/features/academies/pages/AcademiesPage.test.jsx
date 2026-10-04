import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import AcademiesPage from "./AcademiesPage";
import AcademyDetailPage from "./AcademyDetailPage";
import { ACADEMIES } from "../data/academies";

const renderAt = (route) => render(
  <Routes>
    <Route path="/academies" element={<AcademiesPage />} />
    <Route path="/academies/:id" element={<AcademyDetailPage />} />
  </Routes>,
  { route },
);

describe("AcademiesPage (directory)", () => {
  it("lists every academy and flags the content as demo data", () => {
    renderAt("/academies");
    expect(screen.getByText("Football Academies")).toBeInTheDocument();
    expect(screen.getByText("Demo data")).toBeInTheDocument();
    ACADEMIES.forEach((a) => expect(screen.getByText(a.name)).toBeInTheDocument());
  });

  it("filters by initial, search term and country", async () => {
    const user = userEvent.setup();
    renderAt("/academies");
    await user.click(screen.getByRole("button", { name: "N" }));
    expect(screen.getByText("Nile Valley Football Academy")).toBeInTheDocument();
    expect(screen.queryByText("Lagos Stars Football Academy")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));
    await user.type(screen.getByLabelText("Search academies"), "dakar");
    expect(screen.getByText("Académie Étoile de Dakar")).toBeInTheDocument();
    expect(screen.queryByText("Atlas Youth Academy")).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Search academies"));
    await user.selectOptions(screen.getByLabelText("Country"), "Ghana");
    expect(screen.getByText("Kumasi Golden Boots Academy")).toBeInTheDocument();
    expect(screen.queryByText("Académie Étoile de Dakar")).not.toBeInTheDocument();
  });

  it("opens the academy page from its card", async () => {
    const user = userEvent.setup();
    renderAt("/academies");
    await user.click(screen.getByText("Lagos Stars Football Academy"));
    expect(screen.getByText("Adewale Ogunleye")).toBeInTheDocument();
  });
});

describe("AcademyDetailPage", () => {
  it("shows details, staff and the first published squad", () => {
    renderAt("/academies/afy");
    expect(screen.getByText("AFY — Académie de Football Yaoundé")).toBeInTheDocument();
    expect(screen.getByText("Paul Mbarga")).toBeInTheDocument();
    expect(screen.getByText("Claude Essama")).toBeInTheDocument();
    expect(screen.getByText("U19 Squad")).toBeInTheDocument();
    expect(screen.getByText("Thierry Mbida")).toBeInTheDocument();
    expect(screen.getByText("Demo data")).toBeInTheDocument();
  });

  it("switches squad by age group and handles unpublished lists", async () => {
    const user = userEvent.setup();
    renderAt("/academies/afy");
    await user.click(screen.getByRole("button", { name: /U17/ }));
    expect(screen.getByText("U17 Squad")).toBeInTheDocument();
    expect(screen.getByText("Brice Ondoa")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /U13/ }));
    expect(screen.getByText(/24 players registered/)).toBeInTheDocument();
  });

  it("says when the academy does not exist", () => {
    renderAt("/academies/nope");
    expect(screen.getByText("Academy not found.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All academies/ })).toHaveAttribute("href", "/academies");
  });
});
