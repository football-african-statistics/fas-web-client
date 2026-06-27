import SectionHeading from "./SectionHeading";
import Badge from "../atoms/Badge";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Molecules/SectionHeading",
  component: SectionHeading,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <div className="fas" style={{ width: 640 }}><Story /></div>],
};

export default meta;

export const Default = {
  args: {
    title: "⚽ Men's Football",
    subtitle: "All divisions — select to browse standings, clubs and statistics",
  },
};

export const WithBadge = {
  args: {
    title: "🟨 Referees",
    subtitle: "CAF licensed officials · 62 active in Cameroon",
    right: <Badge variant="gold">62 Active</Badge>,
  },
};
