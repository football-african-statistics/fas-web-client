import ChanPage from "./ChanPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/ChanPage",
  component: ChanPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
