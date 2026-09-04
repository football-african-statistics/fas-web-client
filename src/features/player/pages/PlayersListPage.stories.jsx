import PlayersListPage from "./PlayersListPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Player/PlayersListPage",
  component: PlayersListPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
