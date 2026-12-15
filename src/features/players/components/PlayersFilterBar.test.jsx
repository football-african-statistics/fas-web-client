import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "../../../test/test-utils";
import PlayersFilterBar from "./PlayersFilterBar";

vi.mock("../../teams/api/teamsApi", () => ({
  fetchTeams: vi.fn(async () => ({ items: [], meta: { total: 0 } })),
  fetchTeam: vi.fn(async () => null),
}));

describe("PlayersFilterBar", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("debounces the name search and keeps exact filters immediate", () => {
    const onChange = vi.fn();
    const filters = { name: "", teamId: "", nationality: "", position: "" };
    const { container } = render(<PlayersFilterBar filters={filters} onFiltersChange={onChange} />);
    const field = (label) => container.querySelector(`input[aria-label="${label}"], select[aria-label="${label}"]`);

    fireEvent.change(field("Search"), { target: { value: "Youssef" } });
    expect(onChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ name: "Youssef" }));

    fireEvent.change(field("Nationality"), { target: { value: "mar" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ nationality: "MAR" }));

    fireEvent.change(field("Position"), { target: { value: "FORWARD" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ position: "FORWARD" }));
  });

  it("clears all filters", () => {
    const onChange = vi.fn();
    const filters = { name: "Youssef", teamId: "t1", nationality: "MAR", position: "FORWARD" };
    render(<PlayersFilterBar filters={filters} onFiltersChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenCalledWith({ name: "", teamId: "", nationality: "", position: "" });
  });
});
