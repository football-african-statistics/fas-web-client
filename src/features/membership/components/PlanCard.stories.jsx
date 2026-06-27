import PlanCard from "./PlanCard";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Membership/PlanCard",
  component: PlanCard,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 460 }}><Story /></div>],
};

export default meta;

export const Clubs = {
  args: {
    title: "🏟 Clubs",
    titleClass: "gold",
    subtitle: "Professional football clubs",
    price: "€500",
    priceColor: "var(--gold)",
    features: [
      { mark: "✓", label: "Tables & Standings" },
      { mark: "✓", label: "Teams" },
      { mark: "✓", label: "Players", note: "+ Contact" },
      { mark: "✓", label: "Transfers" },
      { mark: "✓", label: "Coaches", note: "+ Contact" },
      { mark: "✓", label: "Agents", note: "+ Contact" },
    ],
    button: { label: "Subscribe — Clubs", variant: "g" },
    cardStyle: { borderColor: "rgba(245,200,66,.4)" },
  },
};
