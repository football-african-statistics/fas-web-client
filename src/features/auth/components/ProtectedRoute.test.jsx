import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import ProtectedRoute from "./ProtectedRoute";
import { authState } from "../config/authState";

const tree = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route element={<ProtectedRoute />}>
      <Route path="/secret" element={<p>Secret area</p>} />
    </Route>
  </Routes>
);

describe("ProtectedRoute", () => {
  it("redirects to /login when signed out", () => {
    render(tree, { route: "/secret", preloadedState: authState(null) });
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret area")).not.toBeInTheDocument();
  });

  it("renders the protected content when signed in", () => {
    render(tree, { route: "/secret", preloadedState: authState("player") });
    expect(screen.getByText("Secret area")).toBeInTheDocument();
  });
});
