import AbroadRegionPage from "./AbroadRegionPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Abroad/AbroadRegionPage",
  component: AbroadRegionPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
