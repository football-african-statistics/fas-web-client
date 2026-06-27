import FaqPage from "./FaqPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Faq/FaqPage",
  component: FaqPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
