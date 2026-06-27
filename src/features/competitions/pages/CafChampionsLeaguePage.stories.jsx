import CafChampionsLeaguePage from "./CafChampionsLeaguePage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/CafChampionsLeaguePage",
  component: CafChampionsLeaguePage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
