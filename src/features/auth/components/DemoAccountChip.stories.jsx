import { fn } from "storybook/test";
import DemoAccountChip from "./DemoAccountChip";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Auth/DemoAccountChip",
  component: DemoAccountChip,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
  args: { onClick: fn() },
};

export default meta;

export const Player = { args: { avatar: "⚽", label: "player", title: "player@fas.africa" } };
export const Coach = { args: { avatar: "🧑‍💼", label: "coach", title: "coach@fas.africa" } };
