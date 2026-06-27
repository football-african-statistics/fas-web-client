import StatsCard from "./StatsCard";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Sidebar/StatsCard",
  component: StatsCard,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 300 }}><Story /></div>],
};

export default meta;

export const Default = {};
