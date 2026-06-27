import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import DemoAccountChip from "./DemoAccountChip";

describe("DemoAccountChip", () => {
  it("renders the avatar and label", () => {
    render(<DemoAccountChip avatar="⚽" label="player" title="player@fas.africa" />);
    const btn = screen.getByRole("button", { name: /player/ });
    expect(btn).toHaveAttribute("title", "player@fas.africa");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    render(<DemoAccountChip avatar="🧑‍💼" label="coach" onClick={onClick} />);
    await userEvent.click(screen.getByRole("button", { name: /coach/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
