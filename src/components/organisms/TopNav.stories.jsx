import TopNav from "./TopNav";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Organisms/TopNav",
  component: TopNav,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
