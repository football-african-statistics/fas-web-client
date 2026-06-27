import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import EntityForm from "./EntityForm";

const fields = [
  { name: "name", label: "Country", required: true },
  { name: "code", label: "Code" },
  { name: "countryId", label: "Country select", type: "select", required: true, options: [{ value: "eg", label: "Egypt" }] },
];

const fieldInput = (label) => screen.getByText(label).closest("label").querySelector("input");
const fieldSelect = (label) => screen.getByText(label).closest("label").querySelector("select");

describe("EntityForm", () => {
  it("submits the entered values and resets", async () => {
    const onSubmit = vi.fn();
    render(<EntityForm fields={fields} submitLabel="Add country" onSubmit={onSubmit} />);

    const name = fieldInput("Country");
    await userEvent.type(name, "Morocco");
    await userEvent.selectOptions(fieldSelect("Country select"), "eg");
    await userEvent.click(screen.getByRole("button", { name: "Add country" }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: "Morocco", countryId: "eg" }));
    expect(name.value).toBe(""); // reset after submit
  });

  it("blocks submit and shows validation for required fields", async () => {
    const onSubmit = vi.fn();
    render(<EntityForm fields={fields} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Country is required")).toBeInTheDocument();
  });
});
