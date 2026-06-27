import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import Can from "./Can";
import { authState } from "../config/authState";

describe("Can", () => {
  it("renders children when the role holds the permission", () => {
    render(<Can permission="transfers:manage"><span>ok</span></Can>, {
      preloadedState: authState("club"),
    });
    expect(screen.getByText("ok")).toBeInTheDocument();
  });

  it("renders nothing when the role lacks the permission", () => {
    render(<Can permission="transfers:manage"><span>ok</span></Can>, {
      preloadedState: authState("player"),
    });
    expect(screen.queryByText("ok")).not.toBeInTheDocument();
  });

  it("renders the fallback when denied", () => {
    render(
      <Can permission="users:manage" fallback={<span>nope</span>}><span>ok</span></Can>,
      { preloadedState: authState("player") },
    );
    expect(screen.getByText("nope")).toBeInTheDocument();
    expect(screen.queryByText("ok")).not.toBeInTheDocument();
  });
});
