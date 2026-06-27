import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashSection from "./DashSection";

describe("DashSection", () => {
  it("renders the title and children", () => {
    render(<DashSection id="stats" title="Statistics"><p>body</p></DashSection>);
    expect(screen.getByRole("heading", { name: /Statistics/ })).toBeInTheDocument();
    expect(screen.getByText("body")).toBeInTheDocument();
  });

  it("exposes the id as an anchor target", () => {
    const { container } = render(<DashSection id="billing" title="Subscription">x</DashSection>);
    expect(container.querySelector("section#billing")).toBeInTheDocument();
  });

  it("renders the actions slot", () => {
    render(<DashSection id="p" title="Profile" actions={<button>Edit</button>}>x</DashSection>);
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });
});
