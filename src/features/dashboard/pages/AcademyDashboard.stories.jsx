import AcademyDashboard from "./AcademyDashboard";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/Pages/AcademyDashboard",
  component: AcademyDashboard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withRole(ROLES.ACADEMY)],
};
export default meta;
export const Default = {};
