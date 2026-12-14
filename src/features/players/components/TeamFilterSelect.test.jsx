import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "../../../test/test-utils";

const teams = [
  { id: "t1", name: "Wydad AC" },
  { id: "t2", name: "Raja CA" },
];

vi.mock("../../teams/api/teamsApi", () => ({
  fetchTeams: vi.fn(async () => ({ items: teams, meta: { total: 2 } })),
  fetchTeam: vi.fn(async (id) => teams.find((t) => t.id === id) ?? null),
}));

import TeamFilterSelect from "./TeamFilterSelect";

describe("TeamFilterSelect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads teams lazily while typing and selects one from the listbox", async () => {
    const onChange = vi.fn();
    render(<TeamFilterSelect value="" onChange={onChange} />);

    const input = screen.getByRole("combobox", { name: "Team filter" });
    fireEvent.focus(input);
    await waitFor(() => expect(screen.getByText("Wydad AC")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Raja CA"));
    expect(onChange).toHaveBeenCalledWith("t2");
    expect(input.value).toBe("Raja CA");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("selecting All teams clears the filter", async () => {
    const onChange = vi.fn();
    render(<TeamFilterSelect value="t1" onChange={onChange} />);

    const input = screen.getByRole("combobox", { name: "Team filter" });
    await waitFor(() => expect(input.value).toBe("Wydad AC"));
    fireEvent.focus(input);
    fireEvent.click(screen.getByRole("option", { name: "All teams" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
