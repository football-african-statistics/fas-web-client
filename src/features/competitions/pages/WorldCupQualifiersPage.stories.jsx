import WorldCupQualifiersPage from "./WorldCupQualifiersPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/WorldCupQualifiersPage",
  component: WorldCupQualifiersPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
