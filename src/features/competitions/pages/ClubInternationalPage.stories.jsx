import ClubInternationalPage from "./ClubInternationalPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/ClubInternationalPage",
  component: ClubInternationalPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
