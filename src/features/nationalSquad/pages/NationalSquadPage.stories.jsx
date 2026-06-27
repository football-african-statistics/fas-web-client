import NationalSquadPage from "./NationalSquadPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/NationalSquad/NationalSquadPage",
  component: NationalSquadPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
