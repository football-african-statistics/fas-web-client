import { describe, it, expect, vi } from "vitest";
import { render, screen } from "../../../test/test-utils";

vi.mock("../hooks/useIngest", () => ({
  useUploadDocument: () => ({
    mutateAsync: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isSuccess: false,
    error: null,
  }),
}));

import DocumentUpload from "./DocumentUpload";

describe("DocumentUpload template selection", () => {
  it("preselects the template chosen from the guide", () => {
    render(<DocumentUpload preferredType="PLAYER_CV" />);

    expect(screen.getByRole("combobox")).toHaveValue("PLAYER_CV");
    expect(screen.getByText(/What it extracts/i)).toBeInTheDocument();
  });

  it("updates the selected template when the guide chooses another one", () => {
    const { rerender } = render(<DocumentUpload preferredType="PLAYER_CV" />);
    expect(screen.getByRole("combobox")).toHaveValue("PLAYER_CV");

    rerender(<DocumentUpload preferredType="REFEREE_EVALUATION" />);
    expect(screen.getByRole("combobox")).toHaveValue("REFEREE_EVALUATION");
  });

  it("offers the academy template in the upload selector", () => {
    render(<DocumentUpload preferredType="ACADEMY" />);

    expect(screen.getByRole("combobox")).toHaveValue("ACADEMY");
    expect(screen.getByRole("option", { name: /Academy/i })).toBeInTheDocument();
  });
});
