import MarketValuePage from "./MarketValuePage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/MarketValue/MarketValuePage",
  component: MarketValuePage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
