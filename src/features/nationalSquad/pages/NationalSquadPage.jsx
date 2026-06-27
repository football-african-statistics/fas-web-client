import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import StatBox from "../../../components/atoms/StatBox";
import { Card, CardHead } from "../../../components/atoms/Card";

const squad = [
  { pos: "GK", players: [
    { num: 16, name: "André Onana", club: "Man United 🏴", caps: 47, val: "€32M" },
    { num: 1, name: "Fabrice Ondoa", club: "Wuhan 🇨🇳", caps: 38, val: "€2M" },
  ] },
  { pos: "DEF", players: [
    { num: 3, name: "Nouhou Tolo", club: "Seattle 🇺🇸", caps: 41, val: "€5M" },
    { num: 2, name: "Collins Fai", club: "Al-Tai 🇸🇦", caps: 56, val: "€2M" },
    { num: 5, name: "Michael Ngadeu", club: "Saint-Étienne 🇫🇷", caps: 62, val: "€3M" },
  ] },
  { pos: "MID", players: [
    { num: 99, name: "Zambo Anguissa ★", club: "Napoli 🇮🇹", caps: 72, val: "€55M", star: true },
    { num: 8, name: "Martin Hongla", club: "Hellas Verona 🇮🇹", caps: 34, val: "€6M" },
    { num: 18, name: "Pierre Kunde", club: "Olympiacos 🇬🇷", caps: 29, val: "€7M" },
  ] },
  { pos: "FWD", players: [
    { num: 9, name: "Vincent Aboubakar", club: "Hannover 🇩🇪", caps: 97, val: "€4M" },
    { num: 10, name: "Karl Toko Ekambi", club: "Abha 🇸🇦", caps: 60, val: "€8M" },
    { num: 12, name: "Bryan Mbeumo", club: "Brentford 🏴", caps: 22, val: "€45M" },
  ] },
];

const NationalSquadPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const groupLabel = (pos) =>
    pos === "GK" ? t("p5.sq.goalkeepers") : pos === "DEF" ? t("p5.sq.defenders") : pos === "MID" ? t("p5.sq.midfielders") : t("p5.sq.forwards");
  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#0a1a0a 0%,#060e06 100%)" }}
        eyebrow={t("p5.sq.eyebrow")}
        title="🦁 Cameroon — Indomitable Lions"
        subtitle={t("p5.sq.sub")}
        badges={<><Badge variant="green">{t("p5.sq.b26")}</Badge><Badge variant="gold">FIFA #47</Badge><Badge variant="blue">{t("p5.sq.b5x")}</Badge></>}
      />
      <div className="wrap">
        <div className="stat-grid sg4" style={{ marginBottom: 18 }}>
          <StatBox value="26" label={t("p5.sq.sSize")} variant="green" />
          <StatBox value="27.4" label={t("p5.sq.sAvgAge")} variant="gold" />
          <StatBox value="€210M" label={t("p5.sq.sValue")} variant="white" />
          <StatBox value="18" label={t("p5.sq.sAbroad")} variant="blue" />
        </div>

        <Card style={{ maxWidth: 820 }}>
          <CardHead title={t("p5.sq.fullSquad")} right={<Badge variant="green">26</Badge>} />
          <div style={{ padding: "0 16px 8px" }}>
            {squad.map((group) => (
              <div key={group.pos}>
                <div className="squad-pos-lbl">{groupLabel(group.pos)}</div>
                {group.players.map((p) => (
                  <div className="squad-nation" key={p.num} onClick={() => navigate("/player")}>
                    <div className="sn-pos">{group.pos}</div>
                    <div className="sn-num">{p.num}</div>
                    <div style={{ flex: 1 }}>
                      <div className={`sn-name ${p.star ? "green" : ""}`} style={p.star ? { color: "var(--green)" } : undefined}>{p.name}</div>
                      <div className="sn-club">{p.club}</div>
                    </div>
                    <div className="sn-caps">{p.caps} {t("p5.sq.caps")}</div>
                    <div className="sn-val">{p.val}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default NationalSquadPage;
