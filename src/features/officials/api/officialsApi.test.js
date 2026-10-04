import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchReferees,
  createReferee,
  updateReferee,
  deleteReferee,
  fetchMatchRefereeCrew,
  assignReferee,
  removeRefereeAssignment,
  publishRefereeCrew,
  fetchRefereeEvaluations,
  fetchRefereeEvaluationSummary,
  fetchRefereeMatchHistory,
  createRefereeEvaluation,
  fetchMyReferee,
  linkRefereeUser,
  updateRefereeEvaluation,
  deleteRefereeEvaluation,
} from "./officialsApi";

describe("officialsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchReferees forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ referees: { items: [{ id: "r1" }], meta: { total: 1 } } });
    const res = await fetchReferees({ page: 1, limit: 20 });
    expect(res).toEqual({ items: [{ id: "r1" }], meta: { total: 1 } });
    const [, , opts] = graphqlRequest.mock.calls[0];
    expect(opts?.auth).toBeFalsy();
  });

  it("createReferee sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeCreate: { id: "r1" } });
    await createReferee({
      federationId: "f1",
      firstName: "Bakary",
      lastName: "Gassama",
      dateOfBirth: "1979-01-01",
      badgeType: "FIFA",
      nationality: "Gambia",
      city: "Banjul",
    });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toMatchObject({ firstName: "Bakary", federationId: "f1" });
    expect(opts.auth).toBe(true);
  });

  it("updateReferee passes ONLY input (with id inside) — refereeUpdate has no separate id arg", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeUpdate: { id: "r1" } });
    await updateReferee("r1", { city: "Serrekunda" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "r1", city: "Serrekunda" } });
    expect(vars.id).toBeUndefined();
    expect(opts.auth).toBe(true);
  });

  it("deleteReferee resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeDelete: true });
    await expect(deleteReferee("r1")).resolves.toBe(true);
  });

  it("fetchMatchRefereeCrew is public and passes the matchId", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchRefereeCrew: [{ role: "MAIN" }] });
    await expect(fetchMatchRefereeCrew("m1")).resolves.toEqual([{ role: "MAIN" }]);
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ matchId: "m1" });
    expect(opts?.auth).toBeFalsy();
  });

  it("crew mutations require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeAssign: { id: "a1" } });
    await assignReferee({ matchId: "m1", refereeId: "r1", role: "MAIN" });
    expect(graphqlRequest.mock.calls[0][1].input).toEqual({ matchId: "m1", refereeId: "r1", role: "MAIN" });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ refereeAssignmentRemove: true });
    await expect(removeRefereeAssignment("a1")).resolves.toBe(true);
    expect(graphqlRequest.mock.calls[1][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ refereeCrewPublish: 3 });
    await expect(publishRefereeCrew("m1")).resolves.toBe(3);
    expect(graphqlRequest.mock.calls[2][1]).toEqual({ matchId: "m1" });
  });

  it("evaluation reads pass the refereeId and createRefereeEvaluation requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeEvaluationSummary: { evaluationsCount: 2, avgOverall: 7.5 } });
    await expect(fetchRefereeEvaluationSummary("r1")).resolves.toMatchObject({ avgOverall: 7.5 });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ refereeId: "r1" });

    graphqlRequest.mockResolvedValueOnce({ refereeEvaluations: [] });
    await fetchRefereeEvaluations("r1");
    graphqlRequest.mockResolvedValueOnce({ refereeMatchHistory: [] });
    await fetchRefereeMatchHistory("r1");
    expect(graphqlRequest.mock.calls[2][1]).toEqual({ refereeId: "r1" });

    graphqlRequest.mockResolvedValueOnce({ refereeEvaluationCreate: { id: "e1" } });
    const input = { refereeId: "r1", gameControl: 8, ruleApplication: 7, positioning: 8, communication: 9 };
    await createRefereeEvaluation(input);
    expect(graphqlRequest.mock.calls[3][1].input).toEqual(input);
    expect(graphqlRequest.mock.calls[3][2].auth).toBe(true);
  });
});

describe("officialsApi — vínculo cuenta y edición de evaluaciones", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchMyReferee requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ myReferee: "ok" });
    await expect(fetchMyReferee()).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("myReferee");
    expect(vars).toEqual({});
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("linkRefereeUser sends refereeId + userId", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeLinkUser: "ok" });
    await expect(linkRefereeUser("r1", "u1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("refereeLinkUser");
    expect(vars).toEqual({ refereeId: "r1", userId: "u1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("updateRefereeEvaluation puts the id inside input", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeEvaluationUpdate: "ok" });
    await expect(updateRefereeEvaluation("e1", { positioning: 8 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("refereeEvaluationUpdate");
    expect(vars).toEqual({ input: { id: "e1", positioning: 8 } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("deleteRefereeEvaluation sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeEvaluationDelete: "ok" });
    await expect(deleteRefereeEvaluation("e1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("refereeEvaluationDelete");
    expect(vars).toEqual({ id: "e1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
