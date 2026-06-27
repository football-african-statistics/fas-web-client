import { useTranslation } from "react-i18next";

const stats = [
  { key: "countries", value: "54" },
  { key: "clubs", value: "1,240+" },
  { key: "players", value: "48K+" },
  { key: "comps", value: "320" },
];

/** Platform stat grid (design-system .ph-stats). */
const StatsCard = () => {
  const { t } = useTranslation();
  return (
    <div className="ph-stats">
      {stats.map((stat) => (
        <div className="ph-stat" key={stat.key}>
          <div className="ph-stat-val">{stat.value}</div>
          <div className="ph-stat-lbl">{t(`home.stats.${stat.key}`)}</div>
        </div>
      ))}
    </div>
  );
};

export default StatsCard;
