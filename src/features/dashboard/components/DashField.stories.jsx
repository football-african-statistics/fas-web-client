import DashField from "./DashField";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashField",
  component: DashField,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 300 }}><Story /></div>],
};

export default meta;

export const TextInput = {
  args: { label: "Country name", children: <input className="dash-input" placeholder="e.g. Egypt" /> },
};

export const Select = {
  args: {
    label: "League",
    children: (
      <select className="dash-select" defaultValue="">
        <option value="" disabled>Select league</option>
        <option>Egyptian Premier League</option>
      </select>
    ),
  },
};

export const WithError = {
  args: { label: "Name", error: "Name is required", children: <input className="dash-input" /> },
};
