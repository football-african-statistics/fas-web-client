import AdminDashboard from "./AdminDashboard";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Admin/AdminDashboard",
  component: AdminDashboard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withRole(ROLES.PLATFORM_ADMIN)],
};
export default meta;
export const Default = {};
