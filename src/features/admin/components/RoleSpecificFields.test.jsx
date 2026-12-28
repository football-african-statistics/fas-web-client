import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import RoleSpecificFields from "./RoleSpecificFields";

const data = {
  countries: { isLoading: false },
  competitions: { isLoading: false },
  countryOptions: [{ value: "RW", label: "Rwanda (RW)" }],
  competitionOptions: [{ value: "comp-1", label: "BK Pro League" }],
  entities: { team: [{ id: "team-1", name: "APR FC" }] },
  entitiesLoading: false,
};

describe("RoleSpecificFields", () => {
  it("renders a country select for EDITOR_COUNTRY", async () => {
    const onChange = vi.fn();
    render(<RoleSpecificFields roleCode="EDITOR_COUNTRY" onChange={onChange} data={data} />);
    await userEvent.selectOptions(screen.getByLabelText("Country (ISO alpha-2)"), "RW");
    expect(onChange).toHaveBeenCalledWith({ countryCode: "RW" });
  });

  it("renders a competition select for EDITOR_LEAGUE", async () => {
    const onChange = vi.fn();
    render(<RoleSpecificFields roleCode="EDITOR_LEAGUE" onChange={onChange} data={data} />);
    await userEvent.selectOptions(screen.getByLabelText("Competition"), "comp-1");
    expect(onChange).toHaveBeenCalledWith({ competitionId: "comp-1" });
  });

  it("renders a profile select for CLUB_ADMIN", async () => {
    const onChange = vi.fn();
    render(<RoleSpecificFields roleCode="CLUB_ADMIN" onChange={onChange} data={data} />);
    await userEvent.selectOptions(screen.getByLabelText("Club / national team"), "team-1");
    expect(onChange).toHaveBeenCalledWith({ entityId: "team-1" });
  });

  it("renders nothing for PUBLIC", () => {
    const { container } = render(<RoleSpecificFields roleCode="PUBLIC" data={data} />);
    expect(container).toBeEmptyDOMElement();
  });
});
