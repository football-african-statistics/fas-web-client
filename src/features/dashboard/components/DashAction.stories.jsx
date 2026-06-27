import DashAction from "./DashAction";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashAction",
  component: DashAction,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { variant: { control: "inline-radio", options: ["g", "o", "r"] } },
};

export default meta;

export const Primary = {
  decorators: [withRole(ROLES.PLAYER)],
  args: { children: "Edit profile", variant: "g" },
};

export const Outline = {
  decorators: [withRole(ROLES.PLAYER)],
  args: { children: "Manage plan", variant: "o" },
};

export const Danger = {
  decorators: [withRole(ROLES.PLATFORM_ADMIN)],
  args: { children: "Suspend", variant: "r", permission: "users:manage" },
};

/** Gated action a player lacks → renders nothing. */
export const HiddenForRole = {
  decorators: [withRole(ROLES.PLAYER)],
  args: { children: "Manage users", permission: "users:manage" },
};
