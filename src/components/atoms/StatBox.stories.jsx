import StatBox from "./StatBox";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/StatBox",
  component: StatBox,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: {
    variant: { control: "select", options: ["green", "gold", "blue", "red", "white"] },
  },
};

export default meta;

export const Default = { args: { value: "38", label: "Apps", variant: "green" } };

export const Grid = {
  render: () => (
    <div className="fas stat-grid sg4" style={{ width: 460 }}>
      <StatBox value="38" label="Apps" variant="green" />
      <StatBox value="11" label="Goals" variant="gold" />
      <StatBox value="9" label="Assists" variant="blue" />
      <StatBox value="1" label="Red" variant="red" />
    </div>
  ),
};
