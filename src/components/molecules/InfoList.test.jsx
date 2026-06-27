import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../test/test-utils";
import InfoList from "./InfoList";

const rows = [
  { k: "President", v: "Mbappé Léppé" },
  { k: "Founded", v: "1930" },
];

describe("InfoList", () => {
  it("renders each key/value pair", () => {
    render(<InfoList rows={rows} />);
    expect(screen.getByText("President")).toBeInTheDocument();
    expect(screen.getByText("Mbappé Léppé")).toBeInTheDocument();
    expect(screen.getByText("Founded")).toBeInTheDocument();
    expect(screen.getByText("1930")).toBeInTheDocument();
  });

  it("applies the value class modifier", () => {
    render(<InfoList rows={[{ k: "Total Clubs", v: "44", vClassName: "green" }]} />);
    expect(screen.getByText("44")).toHaveClass("iv", "green");
  });

  it("fires the row onClick handler", async () => {
    const onClick = vi.fn();
    render(<InfoList rows={[{ k: "Head Coach", v: "Marc Brys", onClick }]} />);
    await userEvent.click(screen.getByText("Marc Brys"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
