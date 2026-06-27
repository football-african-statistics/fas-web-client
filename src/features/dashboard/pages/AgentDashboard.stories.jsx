import AgentDashboard from "./AgentDashboard";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/Pages/AgentDashboard",
  component: AgentDashboard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [withRole(ROLES.AGENT)],
};
export default meta;
export const Default = {};
