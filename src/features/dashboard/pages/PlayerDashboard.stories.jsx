import PlayerDashboard from "./PlayerDashboard";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/Pages/PlayerDashboard",
  component: PlayerDashboard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withRole(ROLES.PLAYER)],
};
export default meta;
export const Default = {};
