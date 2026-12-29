import { describe, it, expect } from "vitest";
import { ADMIN_SECTIONS } from "./adminSections";
import CompetitionsAdmin from "../../competitions/components/CompetitionsAdmin";
import TeamsAdmin from "../../teams/components/TeamsAdmin";

describe("adminSections", () => {
  it("las rutas legacy de estructura usan los CRUD reales de la API", () => {
    expect(ADMIN_SECTIONS.leagues).toBe(CompetitionsAdmin);
    expect(ADMIN_SECTIONS.clubs).toBe(TeamsAdmin);
  });

  it("no expone una sección independiente de vínculos de cuenta", () => {
    expect(ADMIN_SECTIONS.accountLinks).toBeUndefined();
  });
});