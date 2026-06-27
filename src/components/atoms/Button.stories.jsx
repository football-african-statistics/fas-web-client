import Button from "./Button";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/Button",
  component: Button,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: "#050B14" }],
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "outline"],
      description: "Visual style of the button",
    },
    onClick: { action: "clicked" },
    className: { control: "text" },
  },
};

export default meta;

export const Primary = {
  args: {
    children: "Subscribe",
    variant: "primary",
  },
};

export const Secondary = {
  args: {
    children: "View More",
    variant: "secondary",
  },
};

export const Outline = {
  args: {
    children: "Log In",
    variant: "outline",
  },
};

export const AllVariants = {
  render: () => (
    <div className="flex flex-col gap-4" style={{ background: "#050B14", padding: "24px", borderRadius: "12px" }}>
      <Button variant="primary">Subscribe → Primary</Button>
      <Button variant="secondary">View More · Secondary</Button>
      <Button variant="outline">Log In · Outline</Button>
    </div>
  ),
};
