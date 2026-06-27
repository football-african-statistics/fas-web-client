import RoleTag from "./RoleTag";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/RoleTag",
  component: RoleTag,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
  argTypes: { role: { control: "select", options: Object.values(ROLES) } },
};

export default meta;

export const Player = { args: { role: ROLES.PLAYER } };
export const Admin = { args: { role: ROLES.PLATFORM_ADMIN } };

export const AllRoles = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {Object.values(ROLES).map((r) => <RoleTag key={r} role={r} />)}
    </div>
  ),
};
