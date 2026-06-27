import NewsPage from "./NewsPage";
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/News/NewsPage",
  component: NewsPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
