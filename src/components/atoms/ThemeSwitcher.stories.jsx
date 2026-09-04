import ThemeSwitcher from "./ThemeSwitcher";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/ThemeSwitcher",
  component: ThemeSwitcher,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
