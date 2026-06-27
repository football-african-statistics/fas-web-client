import RefereeDashboard from "./RefereeDashboard";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/Pages/RefereeDashboard",
  component: RefereeDashboard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withRole(ROLES.REFEREE)],
};
export default meta;
export const Default = {};
