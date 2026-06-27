import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import EntityTable from "./EntityTable";
import { authState } from "../../auth/config/authState";

const columns = [
  { key: "name", label: "Player" },
  { key: "position", label: "Pos" },
];
const rows = [
  { id: "1", name: "Sadio Mané", position: "FW" },
  { id: "2", name: "Mohamed Sherif", position: "FW" },
];

describe("EntityTable", () => {
  it("renders a row per record", () => {
    render(<EntityTable columns={columns} rows={rows} />);
    expect(screen.getByText("Sadio Mané")).toBeInTheDocument();
    expect(screen.getByText("Mohamed Sherif")).toBeInTheDocument();
  });

  it("shows the empty state when there are no rows", () => {
    render(<EntityTable columns={columns} rows={[]} empty="Nothing here" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("uses a custom cell renderer", () => {
    const cols = [{ key: "name", label: "Player", render: (r) => <b>{r.name.toUpperCase()}</b> }];
    render(<EntityTable columns={cols} rows={[rows[0]]} />);
    expect(screen.getByText("SADIO MANÉ")).toBeInTheDocument();
  });

  it("fires onDelete when an allowed role removes a row", async () => {
    const onDelete = vi.fn();
    render(<EntityTable columns={columns} rows={rows} onDelete={onDelete} deletePermission="roster:manage" />, {
      preloadedState: authState("club"),
    });
    const buttons = screen.getAllByRole("button", { name: "Remove" });
    await userEvent.click(buttons[0]);
    expect(onDelete).toHaveBeenCalledWith(rows[0]);
  });

  it("hides the delete control when the role lacks the permission", () => {
    render(<EntityTable columns={columns} rows={rows} onDelete={vi.fn()} deletePermission="roster:manage" />, {
      preloadedState: authState("player"),
    });
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });
});
