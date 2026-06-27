import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import { Card, CardHead, CardBody } from "./Card";

describe("Card", () => {
  it("renders the card container with children", () => {
    render(<Card>content</Card>);
    expect(screen.getByText("content")).toHaveClass("card");
  });

  it("CardHead renders a title and an optional right slot", () => {
    render(<CardHead title="Squad 2024/25" right={<span>25</span>} />);
    const title = screen.getByText("Squad 2024/25");
    expect(title).toHaveClass("card-title");
    expect(screen.getByText("25")).toBeInTheDocument();
  });

  it("CardBody wraps content in the body class", () => {
    render(<CardBody>body text</CardBody>);
    expect(screen.getByText("body text")).toHaveClass("card-body");
  });

  it("composes head + body inside a card", () => {
    render(
      <Card>
        <CardHead title="Club Details" />
        <CardBody>President</CardBody>
      </Card>,
    );
    expect(screen.getByText("Club Details")).toBeInTheDocument();
    expect(screen.getByText("President")).toBeInTheDocument();
  });
});
