import DashInfoRow from "./DashInfoRow";
import Badge from "../../../components/atoms/Badge";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashInfoRow",
  component: DashInfoRow,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 360 }}><Story /></div>],
};

export default meta;

export const Text = { args: { label: "Plan", children: "Player Package 1 · €25/yr" } };

export const WithBadge = {
  args: { label: "Status", children: <Badge variant="green">Active</Badge> },
};

export const List = {
  render: () => (
    <div className="card" style={{ padding: 12 }}>
      <DashInfoRow label="Appearances">24</DashInfoRow>
      <DashInfoRow label="Goals">11</DashInfoRow>
      <DashInfoRow label="Status"><Badge variant="gold">Pending</Badge></DashInfoRow>
    </div>
  ),
};
