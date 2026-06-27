import Sidebar from "./Sidebar";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Sidebar/Sidebar",
  component: Sidebar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas" style={{ maxWidth: 340 }}><Story /></div>],
};

export default meta;

export const Default = {};
