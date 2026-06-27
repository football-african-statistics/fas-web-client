import AfconPage from "./AfconPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/AfconPage",
  component: AfconPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
