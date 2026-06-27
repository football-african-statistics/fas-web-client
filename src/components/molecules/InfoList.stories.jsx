import InfoList from "./InfoList";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Molecules/InfoList",
  component: InfoList,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;

export const Default = {
  render: () => (
    <div className="fas" style={{ width: 360 }}>
      <InfoList
        rows={[
          { k: "President", v: "Mbappé Léppé" },
          { k: "Head Coach", v: "Jean-Paul Akono 🇨🇲", vClassName: "gold" },
          { k: "Founded", v: "1930" },
          { k: "Stadium", v: "Stade Ahmadou Ahidjo" },
          { k: "Position", v: "1st — Leaders", vClassName: "green" },
        ]}
      />
    </div>
  ),
};
