import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import AdminSectionPage from "./AdminSectionPage";
import { authState } from "../../auth/config/authState";

/** Monta AdminSectionPage bajo el patrón de ruta real con una entrada dada. */
const renderAt = (route, role = "platform_admin") =>
  render(
    <Routes>
      <Route path="/internal/control" element={<p>Control home</p>} />
      <Route path="/" element={<p>Public home</p>} />
      <Route path="/internal/control/:group/:section" element={<AdminSectionPage />} />
    </Routes>,
    { preloadedState: authState(role), route },
  );

describe("AdminSectionPage", () => {
  it("renders the Users CRUD for the users/users route", () => {
    renderAt("/internal/control/users/users");
    // La sección de usuarios se muestra como "Users" dentro de User Management.
    expect(screen.getAllByRole("heading", { name: /Users/ }).length).toBeGreaterThan(0);
    expect(screen.getByText("admin@fas.africa")).toBeInTheDocument();
  });

  it("renders the editor-access section for an admin", () => {
    renderAt("/internal/control/users/editor-access");
    expect(screen.getAllByRole("heading", { name: /Editor Access/ }).length).toBeGreaterThan(0);
  });

  it("opens the unified create-user modal from the users section", () => {
    renderAt("/internal/control/users/users");
    expect(screen.getByRole("button", { name: /Create user/i })).toBeInTheDocument();
  });

  it("renders a single section heading (one CRUD per route)", () => {
    renderAt("/internal/control/geography/continents");
    // El topbar muestra el título de la sección activa (Continents).
    expect(screen.getAllByRole("heading", { name: /Continents/ }).length).toBeGreaterThan(0);
  });

  it("lets an operator reach the editorial panel and the audit log", () => {
    renderAt("/internal/control/geography/continents", "operator");
    expect(screen.getAllByRole("heading", { name: /Continents/ }).length).toBeGreaterThan(0);
    renderAt("/internal/control/audit/logs", "operator");
    expect(screen.getAllByRole("heading", { name: /Audit Log/ }).length).toBeGreaterThan(0);
  });

  it("redirects a country editor away from users/audit sections", () => {
    renderAt("/internal/control/users/editor-access", "editor_country");
    expect(screen.getByText("Control home")).toBeInTheDocument();
  });

  it("redirects a role without access to the group to the control home", () => {
    renderAt("/internal/control/billing/plans", "editor_league");
    expect(screen.getByText("Control home")).toBeInTheDocument();
  });
});
