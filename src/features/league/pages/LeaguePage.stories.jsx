import LeaguePage from "./LeaguePage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/League/LeaguePage",
  component: LeaguePage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
