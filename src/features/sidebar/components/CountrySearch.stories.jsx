import CountrySearch from "./CountrySearch";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Sidebar/CountrySearch",
  component: CountrySearch,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 280 }}><Story /></div>],
};

export default meta;

export const Default = {};
