import DashboardTopbar from "./DashboardTopbar";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashboardTopbar",
  component: DashboardTopbar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;

export const Player = {
  decorators: [withRole(ROLES.PLAYER)],
  args: { title: "Player Dashboard", subtitle: "Manage your profile" },
};

export const Admin = {
  decorators: [withRole(ROLES.PLATFORM_ADMIN)],
  args: { title: "🛡 Platform Control", subtitle: "Full administrative privileges" },
};
