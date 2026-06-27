import FeaturedCountries from "./FeaturedCountries";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Sidebar/FeaturedCountries",
  component: FeaturedCountries,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 320, background: "var(--bg)" }}><Story /></div>],
};

export default meta;

export const Default = {};
