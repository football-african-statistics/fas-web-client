import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Layout from "./Layout";

describe("Layout", () => {
  it("renders the children inside the main region", () => {
    render(
      <Layout>
        <p>Page content</p>
      </Layout>,
    );
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveTextContent("Page content");
  });

  it("renders the top nav (Subscribe action) and footer chrome", () => {
    render(
      <Layout>
        <p>body</p>
      </Layout>,
    );
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeInTheDocument();
    expect(screen.getByText(/Football African Statistics/i)).toBeInTheDocument();
  });

  it("can hide the secondary nav", () => {
    render(
      <Layout showSubNav={false}>
        <p>body</p>
      </Layout>,
    );
    expect(screen.queryByText("Explore")).not.toBeInTheDocument();
  });
});
