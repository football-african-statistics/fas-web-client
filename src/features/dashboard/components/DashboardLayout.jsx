import { Outlet } from "react-router-dom";
import DashboardSidebar from "./DashboardSidebar";
import Breadcrumbs from "../../../components/molecules/Breadcrumbs";
import ScrollToTop from "../../../components/atoms/ScrollToTop";

/**
 * Admin shell shared by every role dashboard (and the hidden admin panel):
 * a fixed role-aware sidebar plus a scrollable content column. Each page
 * renders its own <DashboardTopbar/> and sections, under the back button and
 * breadcrumbs bar. Scoped with `fas` so the design-system rules apply.
 */
const DashboardLayout = () => (
  <div className="fas dash-shell">
    <ScrollToTop />
    <DashboardSidebar />
    <main className="dash-main">
      <Breadcrumbs />
      <Outlet />
    </main>
  </div>
);

export default DashboardLayout;
