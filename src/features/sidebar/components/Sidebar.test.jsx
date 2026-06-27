import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import Sidebar from "./Sidebar";

describe("Sidebar", () => {
  it("renders the platform headline and intro copy", () => {
    render(<Sidebar />);
    expect(screen.getByText("African")).toBeInTheDocument();
    expect(screen.getByText("Statistics")).toBeInTheDocument();
    expect(screen.getByText(/All 54 nations, one platform/)).toBeInTheDocument();
  });

  it("composes the stats, featured countries and live competitions sections", () => {
    render(<Sidebar />);
    expect(screen.getByText("Countries")).toBeInTheDocument();
    expect(screen.getByText("Featured Countries")).toBeInTheDocument();
    expect(screen.getByText("Live Competitions")).toBeInTheDocument();
  });

  it("selects Cameroon when the featured explore button is clicked", async () => {
    const { store } = render(<Sidebar />);
    await userEvent.click(
      screen.getByRole("button", { name: /Explore Cameroon/ }),
    );
    expect(store.getState().country.selectedCountry).toMatchObject({
      id: "cameroon",
    });
  });
});
