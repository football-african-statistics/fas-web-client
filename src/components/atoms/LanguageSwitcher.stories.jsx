import LanguageSwitcher from "./LanguageSwitcher";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/LanguageSwitcher",
  component: LanguageSwitcher,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
