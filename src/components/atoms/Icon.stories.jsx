import Icon from "./Icon";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/Icon",
  component: Icon,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: "#050B14" }],
    },
  },
  argTypes: {
    name: {
      control: "select",
      options: ["chevron-down", "search", "arrow-right", "globe", "users", "trophy", "bar-chart-3", "credit-card", "shield"],
      description: "Icon name to render",
    },
    size: {
      control: { type: "range", min: 8, max: 48, step: 2 },
      description: "Icon size in pixels",
    },
    className: { control: "text" },
  },
};

export default meta;

export const ChevronDown = {
  args: {
    name: "chevron-down",
    size: 20,
    className: "text-white",
  },
};

export const Search = {
  args: {
    name: "search",
    size: 20,
    className: "text-white",
  },
};

export const ArrowRight = {
  args: {
    name: "arrow-right",
    size: 20,
    className: "text-white",
  },
};

export const AllIcons = {
  render: () => (
    <div style={{ background: "#050B14", padding: "24px", borderRadius: "12px" }} className="flex items-center gap-6">
      {["chevron-down", "search", "arrow-right", "globe", "users", "trophy", "bar-chart-3", "credit-card", "shield", "calendar", "star", "bell", "settings"].map((name) => (
        <div key={name} className="flex flex-col items-center gap-2">
          <Icon name={name} size={24} className="text-[#00D46A]" />
          <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "10px", fontFamily: "monospace" }}>{name}</span>
        </div>
      ))}
    </div>
  ),
};
