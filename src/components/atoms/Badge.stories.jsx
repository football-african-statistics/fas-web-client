import Badge from "./Badge";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/Badge",
  component: Badge,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: {
    variant: { control: "select", options: ["green", "gold", "blue", "red", "dim"] },
    children: { control: "text" },
  },
};

export default meta;

export const Green = { args: { children: "5× AFCON", variant: "green" } };
export const Gold = { args: { children: "FIFA #47", variant: "gold" } };
export const Blue = { args: { children: "138 Profiles", variant: "blue" } };
export const Red = { args: { children: "Relegation", variant: "red" } };
export const Dim = { args: { children: "Coming Soon", variant: "dim" } };

export const AllVariants = {
  render: () => (
    <div className="fas" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Badge variant="green">Green</Badge>
      <Badge variant="gold">Gold</Badge>
      <Badge variant="blue">Blue</Badge>
      <Badge variant="red">Red</Badge>
      <Badge variant="dim">Dim</Badge>
    </div>
  ),
};
