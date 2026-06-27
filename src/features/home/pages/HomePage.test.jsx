import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "../../../test/test-utils";

vi.mock("react-globe.gl", () => ({ default: () => <div data-testid="globe-stub" /> }));

import HomePage from "./HomePage";

describe("HomePage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the platform sidebar", () => {
    render(<HomePage />);
    expect(screen.getByText("Statistics")).toBeInTheDocument();
    expect(screen.getByText(/All 54 nations/)).toBeInTheDocument();
  });
});
