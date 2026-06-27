import SupportPage from "./SupportPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Support/SupportPage",
  component: SupportPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
