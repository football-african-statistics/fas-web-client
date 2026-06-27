import TransfersPage from "./TransfersPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Transfers/TransfersPage",
  component: TransfersPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
