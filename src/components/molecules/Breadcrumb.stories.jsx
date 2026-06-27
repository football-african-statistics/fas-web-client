import Breadcrumb from "./Breadcrumb";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Molecules/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {
  args: {
    items: [
      { label: "🇨🇲 Cameroon", to: "/country" },
      { label: "MTN Elite One" },
      { label: "Standings" },
    ],
  },
};

export const Abroad = {
  args: {
    items: [
      { label: "African Players Abroad", to: "/abroad" },
      { label: "🇪🇺 Europe" },
    ],
  },
};
