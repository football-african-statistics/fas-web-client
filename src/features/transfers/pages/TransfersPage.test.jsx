import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "../../../test/test-utils";
import TransfersPage from "./TransfersPage";
import { loadTransfers, latestYear } from "../data/transfers";

describe("transfers data", () => {
  it("collects the moves of the league players with linked clubs", async () => {
    const rows = await loadTransfers();
    expect(rows.length).toBeGreaterThan(1000);
    expect(latestYear(rows)).toBe(2026);
    expect(rows.every((r) => r.type !== "promotion")).toBe(true);
    expect(rows.some((r) => r.toClub?.path?.startsWith("/country/"))).toBe(true);
    expect(rows.filter((r) => r.type !== "transfer").every((r) => r.fee === 0)).toBe(true);
  }, 120000);
});

describe("TransfersPage", () => {
  it("shows the season header and the latest transfers linked to the players", async () => {
    render(<TransfersPage />);
    expect(screen.getByText("Transfer centre", { selector: ".ch-name" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Season 2026")).toBeInTheDocument(), { timeout: 90000 });
    const firstPlayer = document.querySelector("tbody tr td:nth-child(2) a");
    expect(firstPlayer.getAttribute("href")).toMatch(/^\/country\/.+\/player\//);
  }, 120000);
});
