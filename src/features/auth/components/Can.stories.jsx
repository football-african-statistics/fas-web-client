import Can from "./Can";
import { withRole } from "../stories/withRole";
import { ROLES } from "../config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Auth/Can",
  component: Can,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;

const Demo = (
  <span className="badge bg">🔓 transfers:manage allowed</span>
);

export const Allowed = {
  decorators: [withRole(ROLES.CLUB)],
  args: { permission: "transfers:manage", children: Demo },
};

export const Denied = {
  decorators: [withRole(ROLES.PLAYER)],
  args: {
    permission: "transfers:manage",
    children: Demo,
    fallback: <span className="badge bdim">🔒 hidden for this role</span>,
  },
};
