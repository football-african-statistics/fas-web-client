import CountryPage from "./CountryPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Country/CountryPage",
  component: CountryPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
