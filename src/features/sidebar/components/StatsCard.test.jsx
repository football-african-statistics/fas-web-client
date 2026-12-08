import { describe, it, expect, vi } from "vitest";
import { render, screen } from "../../../test/test-utils";

vi.mock("../../teams/hooks/useTeams", () => ({
  useTeams: () => ({ data: { meta: { total: 714 } } }),
}));
vi.mock("../../players/hooks/usePlayers", () => ({
  usePlayers: () => ({ data: { meta: { total: 9873 } } }),
}));
vi.mock("../../competitions/hooks/useCompetitions", () => ({
  useCompetitions: () => ({ data: { meta: { total: 136 } } }),
}));
vi.mock("../../countries/hooks/useCountries", () => ({
  useCountries: () => ({ data: { meta: { total: 54 } } }),
}));

import StatsCard from "./StatsCard";

describe("StatsCard", () => {
  it("muestra los totales reales de la API, no el tamaño de la página", () => {
    render(<StatsCard />);

    const pairs = [
      ["Countries", "54"],
      ["Clubs", "714"],
      ["Players", "9,873"],
      ["Comps.", "136"],
    ];

    for (const [label, value] of pairs) {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(value)).toBeInTheDocument();
    }
  });
});
