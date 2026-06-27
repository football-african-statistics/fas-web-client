import ClubPage from "./ClubPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Club/ClubPage",
  component: ClubPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
