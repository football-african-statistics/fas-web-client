import DashStats from "./DashStats";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashStats",
  component: DashStats,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <div className="fas" style={{ width: 560 }}><Story /></div>],
};

export default meta;

export const PlayerKpis = {
  args: {
    items: [
      { value: "24", label: "Appearances" },
      { value: "11", label: "Goals", variant: "gold" },
      { value: "7", label: "Assists", variant: "blue" },
      { value: "7.8", label: "Avg rating", variant: "white" },
    ],
  },
};

export const Three = {
  args: {
    items: [
      { value: "180", label: "Prospects" },
      { value: "6", label: "Age groups", variant: "blue" },
      { value: "12", label: "Promoted", variant: "green" },
    ],
  },
};
