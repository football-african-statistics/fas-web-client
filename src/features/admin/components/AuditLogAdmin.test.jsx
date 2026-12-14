import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor, within } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";
import AuditLogAdmin from "./AuditLogAdmin";
import { authState } from "../../auth/config/authState";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

const AUDIT_ITEM = {
  id: "a1",
  actorSub: "sub-1",
  actorEmail: "admin@fas.africa",
  actorRole: "ADMIN",
  action: "editor_scope.assigned",
  serviceName: "auth-service",
  entityType: "user_scope",
  entityId: "s1",
  countryCode: "MA",
  competitionId: null,
  payloadJson: { userId: "u1", scopeType: "COUNTRY", countryCode: "MA" },
  outcome: "SUCCESS",
  errorMessage: null,
  createdAt: "2026-12-12T10:00:00Z",
};

describe("AuditLogAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      AuditLogs: {
        auditLogs: { items: [AUDIT_ITEM], total: 1, page: 1, limit: 25 },
      },
    });
  });

  it("shows audit events to an operator", async () => {
    render(<AuditLogAdmin />, { preloadedState: authState("operator") });
    expect((await screen.findAllByText("admin@fas.africa")).length).toBeGreaterThan(0);
    expect(screen.getByText("editor_scope.assigned")).toBeInTheDocument();
    expect(screen.getAllByText("SUCCESS").length).toBeGreaterThan(0);
  });

  it("expands the payload JSON", async () => {
    render(<AuditLogAdmin />, { preloadedState: authState("operator") });
    const row = (await screen.findAllByText("admin@fas.africa"))[0].closest("tr");
    const toggle = within(row).getByRole("button", { name: "Show payload" });
    expect(within(row).queryByText(/scopeType/)).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(within(row).getByText(/scopeType/)).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Hide payload" })).toBeInTheDocument();
  });

  it("sends filters and pagination to auditLogs", async () => {
    render(<AuditLogAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findAllByText("admin@fas.africa");

    await userEvent.type(screen.getByLabelText("Actor sub"), "sub-1");
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find(
        (c) => c[0].includes("auditLogs(") && c[1]?.actorSub === "sub-1",
      );
      expect(call).toBeTruthy();
      expect(call[1].page).toBe(1);
      expect(call[1].limit).toBe(25);
      expect(call[2].auth).toBe(true);
    });
  });

  it("denies access to country/league editors", () => {
    render(<AuditLogAdmin />, { preloadedState: authState("editor_country") });
    expect(screen.getByText(/do not have permission/i)).toBeInTheDocument();
    expect(graphqlRequest).not.toHaveBeenCalled();
  });
});