import CafConfederationPage from "./CafConfederationPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/CafConfederationPage",
  component: CafConfederationPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
