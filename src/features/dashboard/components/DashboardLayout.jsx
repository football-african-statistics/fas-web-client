import { Outlet } from "react-router-dom";
import DashboardSidebar from "./DashboardSidebar";

/**
 * Admin shell shared by every role dashboard (and the hidden admin panel):
 * a fixed role-aware sidebar plus a scrollable content column. Each page
 * renders its own <DashboardTopbar/> and sections. Scoped with `fas` so the
 * design-system rules apply.
 */
const DashboardLayout = () => (
  <div className="fas dash-shell">
    <DashboardSidebar />
    <main className="dash-main">
      <Outlet />
    </main>
  </div>
);

export default DashboardLayout;
