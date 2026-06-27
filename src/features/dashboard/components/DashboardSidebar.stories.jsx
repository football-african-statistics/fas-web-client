import DashboardSidebar from "./DashboardSidebar";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashboardSidebar",
  component: DashboardSidebar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;

export const Player = { decorators: [withRole(ROLES.PLAYER)] };
export const Club = { decorators: [withRole(ROLES.CLUB)] };
export const Admin = { decorators: [withRole(ROLES.PLATFORM_ADMIN)] };
