import AbroadPage from "./AbroadPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Abroad/AbroadPage",
  component: AbroadPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
