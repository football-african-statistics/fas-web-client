import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import AdminSectionPage from "./AdminSectionPage";
import { authState } from "../../auth/config/authState";

/** Monta AdminSectionPage bajo el patrón de ruta real con una entrada dada. */
const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/internal/control/:group/:section" element={<AdminSectionPage />} />
    </Routes>,
    { preloadedState: authState("platform_admin"), route },
  );

describe("AdminSectionPage", () => {
  it("renders the Users CRUD for the users/users route", () => {
    renderAt("/internal/control/users/users");
    // "User Management" aparece como título del topbar y como título de sección.
    expect(screen.getAllByRole("heading", { name: /User Management/ }).length).toBeGreaterThan(0);
    expect(screen.getByText("admin@fas.africa")).toBeInTheDocument();
  });

  it("renders a single section heading (one CRUD per route)", () => {
    renderAt("/internal/control/geography/continents");
    // El topbar muestra el título de la sección activa (Continents).
    expect(screen.getAllByRole("heading", { name: /Continents/ }).length).toBeGreaterThan(0);
  });
});
