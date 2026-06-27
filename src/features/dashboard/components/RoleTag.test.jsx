import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import RoleTag from "./RoleTag";
import { ROLES } from "../../auth/config/roles";

describe("RoleTag", () => {
  it("renders the role label", () => {
    render(<RoleTag role={ROLES.COACH} />);
    expect(screen.getByText("Coach")).toBeInTheDocument();
  });

  it("renders the admin role", () => {
    render(<RoleTag role={ROLES.PLATFORM_ADMIN} />);
    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
  });

  it("renders nothing for an unknown role", () => {
    const { container } = render(<RoleTag role="ghost" />);
    expect(container).toBeEmptyDOMElement();
  });
});
