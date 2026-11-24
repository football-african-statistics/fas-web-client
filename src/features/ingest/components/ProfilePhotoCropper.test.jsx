import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "../../../test/test-utils";
import userEvent from "@testing-library/user-event";
import ProfilePhotoCropper from "./ProfilePhotoCropper";
import { getCroppedDataUrl } from "../utils/profilePhotoCrop";

vi.mock("react-easy-crop", () => ({
  default: ({ onCropComplete }) => (
    <div data-testid="cropper">
      <button
        type="button"
        onClick={() => onCropComplete({}, { x: 0, y: 0, width: 100, height: 100 })}
      >
        pick-area
      </button>
    </div>
  ),
}));

vi.mock("../utils/profilePhotoCrop", () => ({
  getCroppedDataUrl: vi.fn().mockResolvedValue("data:image/jpeg;base64,AAAA"),
}));

const CROP = { key: "private/player-cvs/p1.jpg", dataUrl: "data:image/jpeg;base64,AAAA" };

describe("ProfilePhotoCropper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["img"]) }),
    );
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
  });

  const renderCropper = (onApply = vi.fn(), onCancel = vi.fn()) => {
    render(
      <ProfilePhotoCropper
        imageUrl="https://example.com/photo.jpg"
        imageKey={CROP.key}
        onApply={onApply}
        onCancel={onCancel}
      />,
    );
    return { onApply, onCancel };
  };

  it("abre el cropper y aplica el recorte con la clave de la imagen elegida", async () => {
    const { onApply } = renderCropper();
    const user = userEvent.setup();

    expect(await screen.findByTestId("cropper")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "pick-area" }));
    await user.click(screen.getByRole("button", { name: "Use cropped photo" }));

    await waitFor(() => expect(onApply).toHaveBeenCalledWith(CROP));
    expect(getCroppedDataUrl).toHaveBeenCalledWith("blob:test", {
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });
  });

  it("no aplica nada hasta que se define el área de recorte", () => {
    renderCropper();
    expect(screen.getByRole("button", { name: "Use cropped photo" })).toBeDisabled();
  });

  it("cierra sin aplicar al pulsar Cancel", async () => {
    const { onApply, onCancel } = renderCropper();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
