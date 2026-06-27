import PageHero from "./PageHero";
import Badge from "../atoms/Badge";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Molecules/PageHero",
  component: PageHero,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {
  args: {
    eyebrow: "FAS Platform",
    title: "Membership Plans",
    subtitle: "One-off annual payment · Choose the plan that fits your role in African football",
  },
};

export const WithBadges = {
  args: {
    eyebrow: "FAS · Global Tracker",
    title: "🌍 African Players Abroad",
    subtitle: "Tracking African talent across every continent · 2024/25 Season",
    badges: (
      <>
        <Badge variant="green">2,840+ Players</Badge>
        <Badge variant="gold">54 Nations</Badge>
        <Badge variant="blue">6 Continents</Badge>
      </>
    ),
  },
};
