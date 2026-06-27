import PlayerPage from "./PlayerPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Player/PlayerPage",
  component: PlayerPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
