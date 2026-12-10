import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import DocumentTypeHelp from "./DocumentTypeHelp";

describe("DocumentTypeHelp", () => {
  it("shows the template guide and selects a template", async () => {
    const onSelectType = vi.fn();
    render(
      <DocumentTypeHelp
        activeType=""
        onSelectType={onSelectType}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(/Document template guide/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Player CV/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Referee Evaluation/i }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getAllByRole("button", { name: /Use this template/i })[0],
    );
    expect(onSelectType).toHaveBeenCalledWith("ACADEMY");
  });

  it("filters templates by search text", async () => {
    render(
      <DocumentTypeHelp
        activeType=""
        onSelectType={() => {}}
        onClose={() => {}}
      />,
    );

    await userEvent.type(screen.getByRole("searchbox"), "referee");

    expect(
      screen.queryByRole("heading", { name: /Player CV/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Referee Appointment/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Referee List/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Referee Evaluation/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Academy/i }),
    ).not.toBeInTheDocument();
  });

  it("shows no-results text when nothing matches", async () => {
    render(
      <DocumentTypeHelp
        activeType=""
        onSelectType={() => {}}
        onClose={() => {}}
      />,
    );

    await userEvent.type(screen.getByRole("searchbox"), "zzzz-not-a-template");
    expect(
      screen.getByText(/No template matches your search/i),
    ).toBeInTheDocument();
  });

  it("does not offer the unclassified template for direct upload", () => {
    render(
      <DocumentTypeHelp
        activeType=""
        onSelectType={() => {}}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(/Reclassify only/i)).toBeInTheDocument();
  });
});
