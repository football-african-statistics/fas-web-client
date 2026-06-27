import LiveCompetitions from "./LiveCompetitions";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Sidebar/LiveCompetitions",
  component: LiveCompetitions,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 320, background: "var(--bg)" }}><Story /></div>],
};

export default meta;

export const Default = {};
