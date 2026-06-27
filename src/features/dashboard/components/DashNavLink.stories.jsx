import DashNavLink from "./DashNavLink";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashNavLink",
  component: DashNavLink,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 220, background: "var(--bg2)", padding: 12 }}><Story /></div>],
};

export default meta;

export const Anchor = { args: { href: "#stats", icon: "📈", children: "Statistics" } };
export const RouterLink = { args: { to: "/", icon: "←", children: "Back to platform" } };
