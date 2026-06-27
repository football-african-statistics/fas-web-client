import SubNav from "./SubNav";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Organisms/SubNav",
  component: SubNav,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
