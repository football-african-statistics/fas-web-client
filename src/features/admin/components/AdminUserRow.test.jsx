import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AdminUserRow from "./AdminUserRow";
import { authState } from "../../auth/config/authState";
import { ROLES } from "../../auth/config/roles";

const user = { name: "Aliou Cissé", email: "coach@fas.africa", role: ROLES.COACH, avatar: "🧑‍💼" };

const renderRow = (preloadedState) =>
  render(
    <table><tbody><AdminUserRow user={user} /></tbody></table>,
    { preloadedState },
  );

describe("AdminUserRow", () => {
  it("renders the account name, email and role label", () => {
    renderRow(authState("platform_admin"));
    expect(screen.getByText("Aliou Cissé")).toBeInTheDocument();
    expect(screen.getByText("coach@fas.africa")).toBeInTheDocument();
    expect(screen.getByText("Coach")).toBeInTheDocument();
  });

  it("shows admin actions for the platform admin", () => {
    renderRow(authState("platform_admin"));
    expect(screen.getByRole("button", { name: "Role" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suspend" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("hides actions when the viewer is not an admin", () => {
    renderRow(authState("coach"));
    expect(screen.queryByRole("button", { name: "Suspend" })).not.toBeInTheDocument();
  });
});
