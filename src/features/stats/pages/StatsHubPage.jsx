import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";

/** Hub de estadísticas — leaderboards continentales (público, mock). */
const TOP_SCORERS = [
  { r: 1, name: "Stéphane Bahoken", team: "Canon Yaoundé", v: 17 },
  { r: 2, name: "Percy Tau", team: "Al Ahly", v: 15 },
  { r: 3, name: "Fashion Sakala", team: "Pyramids", v: 14 },
  { r: 4, name: "Sadio Mané", team: "Al Ahly", v: 13 },
];
const TOP_ASSISTS = [
  { r: 1, name: "Achraf Hakimi", team: "Wydad", v: 11 },
  { r: 2, name: "Zizo", team: "Al Ahly", v: 10 },
  { r: 3, name: "Ilias Chair", team: "Raja", v: 9 },
];
const TOP_MINUTES = [
  { r: 1, name: "René Mbida", team: "Canon · GK", v: "1,980" },
  { r: 2, name: "Blaise Malong", team: "Coton · DEF", v: "1,942" },
  { r: 3, name: "Sébastien Kalla", team: "Tonnerre · MID", v: "1,918" },
];

const Board = ({ title, rows, unit }) => (
  <Card>
    <CardHead title={title} />
    <div style={{ padding: "4px 14px 10px" }}>
      {rows.map((s) => (
        <div className="scorer-row" key={s.r}>
          <div className={`sc-rank ${s.r === 1 ? "gold" : ""}`}>{s.r}</div>
          <div className="sc-info"><div className="sc-name">{s.name}</div><div className="sc-team">{s.team}</div></div>
          <div><div className="sc-goals">{s.v}</div><div className="sc-sub">{unit}</div></div>
        </div>
      ))}
    </div>
  </Card>
);

const StatsHubPage = () => {
  const { t } = useTranslation();
  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#02120f 0%,#041a16 100%)" }}
        eyebrow={t("statsHub.eyebrow", "Statistics")}
        title="📈 Continental Leaderboards"
        subtitle={t("statsHub.sub", "Top performers across African leagues this season.")}
      />
      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 }}>
          <Board title={t("statsHub.scorers", "Top scorers")} rows={TOP_SCORERS} unit="goals" />
          <Board title={t("statsHub.assists", "Top assists")} rows={TOP_ASSISTS} unit="assists" />
          <Board title={t("statsHub.minutes", "Most minutes")} rows={TOP_MINUTES} unit="min" />
        </div>
      </div>
    </div>
  );
};

export default StatsHubPage;
