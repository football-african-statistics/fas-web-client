import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import CountryPage from "./CountryPage";

// CountryPage resolves the slug through `continentMap` (GraphQL). Force that
// request to fail so the component exercises its local 54-country fallback and
// never touches the network during tests.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/country" element={<CountryPage />} />
      <Route path="/country/:slug" element={<CountryPage />} />
    </Routes>,
    { route },
  );

describe("CountryPage", () => {
  it("renders the Cameroon demo content on the plain /country route", () => {
    renderAt("/country");
    expect(screen.getByText("Cameroon")).toBeInTheDocument();
    expect(screen.getByText("Elite One Clubs")).toBeInTheDocument();
    expect(screen.getByText("CMR")).toBeInTheDocument();
  });

  it("renders the country matching the :slug (name + ISO)", () => {
    renderAt("/country/south-africa");
    expect(screen.getByText("South Africa")).toBeInTheDocument();
    expect(screen.getByText("ZA")).toBeInTheDocument();
  });

  it("resolves a different slug to a different country", () => {
    renderAt("/country/egypt");
    expect(screen.getByText("Egypt")).toBeInTheDocument();
    expect(screen.getByText("EG")).toBeInTheDocument();
  });
});
