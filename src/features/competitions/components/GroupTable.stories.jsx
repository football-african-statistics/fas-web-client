import GroupTable from "./GroupTable";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Competitions/GroupTable",
  component: GroupTable,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 320 }}><Story /></div>],
};

export default meta;

export const Default = {
  args: {
    title: "Group C",
    teams: [
      { name: "🇸🇳 Senegal", p: 3, pts: 9, hl: true },
      { name: "🇨🇲 Cameroon", p: 3, pts: 4 },
      { name: "🇬🇦 Gabon", p: 3, pts: 3 },
      { name: "🇹🇬 Togo", p: 3, pts: 0 },
    ],
  },
};
