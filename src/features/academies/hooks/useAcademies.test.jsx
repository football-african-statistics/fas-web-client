import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("../api/academiesApi", () => ({
  fetchAcademies: vi.fn(),
  fetchAcademy: vi.fn(),
}));

import { fetchAcademies, fetchAcademy } from "../api/academiesApi";
import { ACADEMIES } from "../data/academies";
import { academyKey, mergeAcademy, useAcademies, useAcademy } from "./useAcademies";

const wrapper = ({ children }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("academies hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("matches API records to local records by normalized name and country", () => {
    const local = ACADEMIES.find((a) => a.name === "Génération Foot");
    const api = {
      id: "api-uuid",
      name: "Generation Foot",
      iso: "SN",
      gender: "mixed",
      source: "API",
    };

    const merged = mergeAcademy(api, local);

    expect(academyKey(api)).toBe(academyKey(local));
    expect(merged).toMatchObject({
      id: "api-uuid",
      localId: local.id,
      name: "Generation Foot",
      iso: "SN",
      founder: local.founder,
      club: local.club,
    });
  });

  it("keeps API id for navigation and derives the senior-team link", () => {
    const merged = mergeAcademy(
      {
        id: "api-uuid",
        name: "KCCA Soccer Academy",
        iso: "UG",
        source: "API",
        seniorTeamId: "team-1",
        seniorTeam: { id: "team-1", name: "KCCA FC", slug: "kcca-fc" },
      },
      { id: "kcca-soccer-academy", ageGroups: [], squad: [], leagues: [] },
    );

    expect(merged.id).toBe("api-uuid");
    expect(merged.localId).toBe("kcca-soccer-academy");
    expect(merged.club).toMatchObject({ club: "kcca-fc", clubName: "KCCA FC" });
  });

  it("uses the API directory as source of truth when it has data", async () => {
    fetchAcademies.mockResolvedValue({
      items: [
        { id: "api-1", name: "Génération Foot", iso: "SN", gender: "mixed", ageGroups: [], squad: [], leagues: [], source: "API" },
      ],
      meta: { total: 1 },
    });

    const { result } = renderHook(() => useAcademies(), { wrapper });

    await waitFor(() => expect(result.current.isApi).toBe(true));

    expect(fetchAcademies).toHaveBeenCalledWith({ limit: 500 });
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0]).toMatchObject({ id: "api-1", localId: "generation-foot" });
  });

  it("falls back to the curated dataset when the API returns no data", async () => {
    fetchAcademies.mockResolvedValue({ items: [], meta: { total: 0 } });

    const { result } = renderHook(() => useAcademies(), { wrapper });

    await waitFor(() => expect(result.current.isApi).toBe(false));
    expect(result.current.data).toBe(ACADEMIES);
  });

  it("resolves a local slug through name+country instead of querying it as a UUID", async () => {
    const local = ACADEMIES.find((a) => a.id === "right-to-dream-academy");
    fetchAcademies.mockResolvedValue({
      items: [
        {
          id: "api-rtd",
          name: local.name,
          iso: local.iso,
          gender: "F",
          ageGroups: [],
          squad: [],
          leagues: [],
          source: "API",
        },
      ],
      meta: { total: 1 },
    });

    const { result } = renderHook(() => useAcademy(local.id), { wrapper });

    await waitFor(() => expect(result.current.data?.id).toBe("api-rtd"));

    expect(fetchAcademy).not.toHaveBeenCalled();
    expect(fetchAcademies).toHaveBeenCalledWith({
      name: local.name,
      countryCode: local.iso,
      limit: 50,
    });
    expect(result.current.data).toMatchObject({ id: "api-rtd", localId: local.id });
  });

  it("loads API UUIDs directly and falls back to null for unknown ids", async () => {
    fetchAcademy.mockResolvedValue(null);

    const { result } = renderHook(() => useAcademy("33333333-3333-4333-8333-333333333333"), { wrapper });

    await waitFor(() => expect(fetchAcademy).toHaveBeenCalledWith("33333333-3333-4333-8333-333333333333"));
    expect(result.current.data).toBeNull();
  });
});