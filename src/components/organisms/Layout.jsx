import PropTypes from "prop-types";
import TopNav from "./TopNav";
import SubNav from "./SubNav";
import Footer from "../molecules/Footer";

/**
 * App shell for the FAS platform: primary nav + secondary (explore) nav,
 * the routed page content, and the global footer. The `fas` class scopes the
 * ported design-system table/link rules.
 */
const Layout = ({ children, showSubNav = true }) => {
  return (
    <div className="fas">
      <TopNav />
      {showSubNav && <SubNav />}
      <main className="page">{children}</main>
      <Footer />
    </div>
  );
};

Layout.propTypes = {
  children: PropTypes.node.isRequired,
  showSubNav: PropTypes.bool,
};

export default Layout;
