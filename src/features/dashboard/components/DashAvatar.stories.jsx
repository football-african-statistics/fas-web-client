import DashAvatar from "./DashAvatar";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashAvatar",
  component: DashAvatar,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
  argTypes: { size: { control: { type: "range", min: 24, max: 120, step: 2 } } },
};

export default meta;

export const Default = { args: { children: "⚽", size: 38 } };
export const Large = { args: { children: "🛡", size: 80 } };
