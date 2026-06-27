import TermsPage from "./TermsPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Terms/TermsPage",
  component: TermsPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
