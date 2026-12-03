import { describe, it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { render, screen, fireEvent } from "../../test/test-utils";
import StatusMessage from "./StatusMessage";
import PageErrorBoundary from "../organisms/PageErrorBoundary";
import ApiStatusBanner from "../organisms/ApiStatusBanner";
import { reportApi } from "../../lib/apiStatus";

describe("StatusMessage", () => {
  it("not found: explains why and offers to search for the name in the URL", () => {
    render(<StatusMessage kind="notFound" title="Player not found." />, { route: "/country/ghana/club/hearts-of-oak/player/solomon-agbasi" });
    expect(screen.getByText("Player not found.")).toBeInTheDocument();
    expect(screen.getByText(/link may be old/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Search “solomon agbasi”" })).toHaveAttribute("href", "/search?q=solomon%20agbasi");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  });

  it("error: plain-language explanation and a working retry", () => {
    const retry = vi.fn();
    render(<StatusMessage kind="error" onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/couldn't load this information/);
    expect(screen.getByRole("alert")).toHaveTextContent(/filters are kept/);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });
});

describe("PageErrorBoundary", () => {
  afterEach(() => vi.restoreAllMocks());
  const Boom = ({ msg }) => { throw new Error(msg); };

  it("shows a clear message instead of a blank page", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<PageErrorBoundary><Boom msg="x is undefined" /></PageErrorBoundary>);
    expect(screen.getByRole("alert")).toHaveTextContent(/This page couldn't be displayed/);
    expect(screen.queryByText(/x is undefined/)).not.toBeInTheDocument(); // sin detalles técnicos
  });

  it("asks to reload when part of the app couldn't be downloaded (new version)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<PageErrorBoundary><Boom msg="Failed to fetch dynamically imported module: /assets/x.js" /></PageErrorBoundary>);
    expect(screen.getByRole("alert")).toHaveTextContent(/new version of FAS/);
  });
});

describe("ApiStatusBanner", () => {
  afterEach(() => act(() => reportApi(true)));

  it("explains that federation data may be missing while the API is down, and hides when it is back", () => {
    render(<ApiStatusBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => reportApi(false)); // un fallo aislado no basta
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => reportApi(false));
    expect(screen.getByRole("status")).toHaveTextContent(/server isn't responding/);
    act(() => reportApi(true));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("ClubHeader without results", () => {
  it("shows an error with retry instead of zeros that would look like real data", async () => {
    const { default: ClubHeader } = await import("../../features/country/components/ClubHeader");
    const retry = vi.fn();
    const club = { name: "Hearts of Oak", league: { name: "Ghana Premier League" } };
    render(<ClubHeader iso="GH" club={club} matches={[]} matchPath={() => "/"} leaguePath="/" status="error" onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/results couldn't be loaded/);
    expect(screen.queryByText("Matches played")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });
});
