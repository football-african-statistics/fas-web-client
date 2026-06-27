import InternationalCompetitionsPage from "./InternationalCompetitionsPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/InternationalCompetitionsPage",
  component: InternationalCompetitionsPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
