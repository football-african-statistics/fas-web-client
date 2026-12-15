import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "../../test/test-utils";
import DateFieldInput from "./DateFieldInput";

describe("DateFieldInput", () => {
  it("muestra el valor ISO como DD/MM/YYYY", () => {
    render(<DateFieldInput value="1990-03-12" onChange={vi.fn()} />);
    expect(screen.getByLabelText("Date (DD/MM/YYYY)").value).toBe("12/03/1990");
  });

  it("envía el valor ISO al escribir con máscara", () => {
    const onChange = vi.fn();
    render(<DateFieldInput value="" onChange={onChange} />);
    const input = screen.getByLabelText("Date (DD/MM/YYYY)");
    fireEvent.change(input, { target: { value: "12031990" } });
    expect(input.value).toBe("12/03/1990");
    expect(onChange).toHaveBeenCalledWith("1990-03-12");
  });
});
