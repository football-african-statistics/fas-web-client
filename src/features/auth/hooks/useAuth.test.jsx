import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import { useAuth } from "./useAuth";

const Probe = () => {
  const { user, isAuthenticated, roleMeta, error, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="name">{user?.name || "-"}</span>
      <span data-testid="role">{roleMeta?.label || "-"}</span>
      <span data-testid="error">{error || "-"}</span>
      <button onClick={() => login("player@fas.africa", "fas")}>good</button>
      <button onClick={() => login("player@fas.africa", "wrong")}>bad</button>
      <button onClick={() => logout()}>out</button>
    </div>
  );
};

describe("useAuth", () => {
  beforeEach(() => localStorage.clear());

  it("starts signed out", () => {
    render(<Probe />);
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
  });

  it("logs in with valid credentials and exposes role metadata", async () => {
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "good" }));
    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("name")).toHaveTextContent("Sadio Mané");
    expect(screen.getByTestId("role")).toHaveTextContent("Player");
  });

  it("surfaces an error for bad credentials", async () => {
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "bad" }));
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
    expect(screen.getByTestId("error")).toHaveTextContent(/Invalid/);
  });

  it("logs out", async () => {
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "good" }));
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
  });
});
