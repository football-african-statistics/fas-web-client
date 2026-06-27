import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import PageHero from "./PageHero";
import Badge from "../atoms/Badge";

describe("PageHero", () => {
  it("renders the title", () => {
    render(<PageHero title="Membership Plans" />);
    expect(screen.getByText("Membership Plans")).toBeInTheDocument();
  });

  it("renders the eyebrow and subtitle when provided", () => {
    render(<PageHero eyebrow="FAS Platform" title="Membership" subtitle="One-off annual payment" />);
    expect(screen.getByText("FAS Platform")).toBeInTheDocument();
    expect(screen.getByText("One-off annual payment")).toBeInTheDocument();
  });

  it("renders badges and extra children", () => {
    render(
      <PageHero title="Abroad" badges={<Badge variant="green">2,840+ Players</Badge>}>
        <div>extra slot</div>
      </PageHero>,
    );
    expect(screen.getByText("2,840+ Players")).toBeInTheDocument();
    expect(screen.getByText("extra slot")).toBeInTheDocument();
  });
});
