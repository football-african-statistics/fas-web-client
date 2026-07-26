import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchCoaches,
  createCoach,
  updateCoach,
  deleteCoach,
  createCoachHistory,
  updateCoachHistory,
  createTacticalAttribute,
  updateTacticalAttribute,
  createAttributeScore,
  updateAttributeScore,
} from "./coachingApi";

describe("coachingApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchCoaches forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ coaches: { items: [{ id: "c1" }], meta: { total: 1 } } });
    const res = await fetchCoaches({ page: 1, limit: 20 });
    expect(res).toEqual({ items: [{ id: "c1" }], meta: { total: 1 } });
    const [, , opts] = graphqlRequest.mock.calls[0];
    expect(opts?.auth).toBeFalsy();
  });

  it("createCoach forwards the languages list and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachCreate: { id: "c1" } });
    await createCoach({
      firstName: "Walid",
      lastName: "Regragui",
      dateOfBirth: "1975-09-23",
      nationality: "Morocco",
      languages: ["ar", "fr", "en"],
      licenseType: "UEFA Pro",
    });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input.languages).toEqual(["ar", "fr", "en"]);
    expect(opts.auth).toBe(true);
  });

  it("updateCoach injects the id into the input", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachUpdate: { id: "c1" } });
    await updateCoach("c1", { assistantName: "Rachid" });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "c1", input: { id: "c1", assistantName: "Rachid" } });
  });

  it("deleteCoach resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachDelete: true });
    await expect(deleteCoach("c1")).resolves.toBe(true);
  });

  it("createCoachHistory / updateCoachHistory handle the id and auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachHistoryCreate: { id: "h1" } });
    await createCoachHistory({ coachId: "c1", teamName: "Al Ahly", countryCode: "EG", startYear: 2019 });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ coachHistoryUpdate: { id: "h1" } });
    await updateCoachHistory("h1", { endYear: 2022 });
    const [, vars] = graphqlRequest.mock.calls[1];
    expect(vars).toMatchObject({ id: "h1", input: { id: "h1", endYear: 2022 } });
  });

  it("createTacticalAttribute / updateTacticalAttribute handle the id and auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachTacticalAttributeCreate: { id: "a1" } });
    await createTacticalAttribute({ code: "PRESSING", displayName: "High pressing" });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ coachTacticalAttributeUpdate: { id: "a1" } });
    await updateTacticalAttribute("a1", { isActive: false });
    const [, vars] = graphqlRequest.mock.calls[1];
    expect(vars).toMatchObject({ id: "a1", input: { id: "a1", isActive: false } });
  });

  it("createAttributeScore / updateAttributeScore handle the id and auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ coachAttributeScoreCreate: { id: "s1" } });
    await createAttributeScore({ coachId: "c1", attributeId: "a1", scoreValue: 85 });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ coachAttributeScoreUpdate: { id: "s1" } });
    await updateAttributeScore("s1", { scoreValue: 90 });
    const [, vars] = graphqlRequest.mock.calls[1];
    expect(vars).toMatchObject({ id: "s1", input: { id: "s1", scoreValue: 90 } });
  });
});
