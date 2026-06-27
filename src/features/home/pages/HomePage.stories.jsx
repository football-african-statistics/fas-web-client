import HomePage from "./HomePage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Home/HomePage",
  component: HomePage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
