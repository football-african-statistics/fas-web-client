import { Routes, Route } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import DashboardTopbar from "./DashboardTopbar";
import DashSection from "./DashSection";
import DashStats from "./DashStats";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashboardLayout",
  component: DashboardLayout,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;

const DemoPage = () => (
  <>
    <DashboardTopbar title="Player Dashboard" subtitle="Manage your profile" />
    <DashSection id="overview" title="Overview" icon="bar-chart-3">
      <DashStats items={[
        { value: "24", label: "Appearances" },
        { value: "11", label: "Goals", variant: "gold" },
      ]} />
    </DashSection>
  </>
);

export const Player = {
  decorators: [withRole(ROLES.PLAYER)],
  render: () => (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<DemoPage />} />
      </Route>
    </Routes>
  ),
};
