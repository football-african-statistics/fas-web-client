import PropTypes from "prop-types";
import NameTail from "../../../components/atoms/NameTail";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { nationalityName } from "../../../lib/nationality";
import Badge from "../../../components/atoms/Badge";
import { IconText } from "../../../components/atoms/Icon";
import ClubCrest from "../../country/components/ClubCrest";
import { Silhouette } from "../../country/components/PlayerTile";
import { FormationPitch } from "../../country/components/ClubHeader";
import { mainFormationOf, pitchSlotOf, rngOf } from "../../country/data/clubMatches";
import { formatEuros } from "../../country/data/clubProfile";
import HeatmapPitch from "./HeatmapPitch";
import { heatmapPoints } from "../data/playerHeatmap";

const TREND = {
  W: { bg: "var(--green)", icon: "✓" },
  D: { bg: "var(--text3)", icon: "–" },
  L: { bg: "var(--red)", icon: "✕" },
};

const Stat = ({ label, children }) => (
  <div className="ch-stat">
    <div className="ch-lbl">{label}</div>
    {children}
  </div>
);
Stat.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * Cabecera de la ficha de un jugador (mismo estilo que la del club): foto,
 * dorsal, nombre, club y datos básicos; partidos (titular - suplente),
 * tendencia de sus 5 últimos partidos, minutos, goles, asistencias y
 * tarjetas; su puesto en el sistema principal del club y su mapa de calor
 * (generado: playerHeatmap.js). Todo sale de los
 * partidos del club (seasonStats / clubMatchesFrom), como el resto de la ficha.
 */
const PlayerHeader = ({ iso, club, clubPath, p, st, matches, photo, credit, shirt, posLabel, star }) => {
  const { t, i18n } = useTranslation();
  const outcome = { W: t("pages.countryClub.hero.win", "Win"), D: t("pages.countryClub.hero.draw", "Draw"), L: t("pages.countryClub.hero.loss", "Loss") };
  const trend = st.played.slice(0, 5).reverse().map(({ m }) => {
    const home = m.home.club === club.name || m.home.team === club.name;
    const [f, a] = home ? [m.home.score, m.away.score] : [m.away.score, m.home.score];
    return { m, o: f > a ? "W" : f < a ? "L" : "D" };
  });
  const per90 = (n) => (st.minutes ? ((n * 90) / st.minutes).toFixed(2) : "0.00");
  const { formation } = mainFormationOf(club.name, matches);
  const slot = pitchSlotOf(formation, p.pos, Math.floor(rngOf(`slot:${club.name}|${p.name}`)() * 1000));
  const heat = heatmapPoints({ formation, slot, pos: p.pos, seed: `${club.name}|${p.name}`, minutes: st.minutes });

  return (
    <div className="club-hero ch-hero">
      <div className="ch-inner ph-inner">
        <div className="ch-id">
          <span className="pt-hero-photo">
            {photo ? <img src={photo} alt="" title={credit ? `${t("player.photoBy", "Photo")}: ${credit}` : undefined} /> : <Silhouette shirt={shirt} />}
          </span>
          <div className="ch-name">{p.no ? `${p.no} · ` : ""}<NameTail name={p.name}>{star}</NameTail></div>
          <Link to={clubPath} className="ch-league" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ClubCrest iso={iso} name={club.name} size={16} />{club.name}
          </Link>
          <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
            {[posLabel, nationalityName(p.nat, i18n.language), t("coach.age", { count: p.age, defaultValue: "{{count}} years old" })].filter(Boolean).join(" · ")}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            <Badge variant="gold">{formatEuros(p.value)}</Badge>
            {p.role === "captain" && <Badge variant="green">{t("player.captain", "Captain")}</Badge>}
            {p.loanFrom && <Badge variant="blue">{t("pages.countryClub.onLoanFrom", { club: p.loanFrom, defaultValue: "on loan from {{club}}" })}</Badge>}
          </div>
        </div>

        <div className="ch-stats">
          <Stat label={t("pages.countryClub.hero.played", "Matches played")}>
            <div className="ch-big">{st.apps}</div>
            <div className="ch-split" title={t("player.hero.startsSubs", "Starts - substitute")}>({st.starts} - {st.apps - st.starts})</div>
          </Stat>
          <Stat label={t("pages.countryClub.hero.trend", "Form")}>
            <div className="ch-trend">
              {trend.length ? trend.map(({ o, m }) => (
                <Link key={m.id} to={`${clubPath}/match/${m.id}`} title={`${outcome[o]} · ${m.home.team} ${m.home.score}–${m.away.score} ${m.away.team}`} style={{ background: TREND[o].bg }} aria-label={outcome[o]}>
                  <IconText text={TREND[o].icon} size={13} />
                </Link>
              )) : "—"}
            </div>
          </Stat>
          <Stat label={t("player.minutes", "Minutes")}>
            <div className="ch-big">{st.minutes}′</div>
            <div className="ch-split">{st.apps ? `${Math.round(st.minutes / st.apps)}′ / ${t("player.hero.perMatch", "match")}` : "—"}</div>
          </Stat>
          <Stat label={t("leagueActivity.goals", "Goals")}>
            <div className="ch-big" style={{ color: "var(--gold)" }}>{st.goals}</div>
            <div className="ch-split">{per90(st.goals)} / 90′</div>
          </Stat>
          <Stat label={t("leaders.assists", "Assists")}>
            <div className="ch-big" style={{ color: "var(--blue)" }}>{st.assists}</div>
            <div className="ch-split">{per90(st.assists)} / 90′</div>
          </Stat>
          <Stat label={t("player.hero.cards", "Cards")}>
            <div className="ch-big" style={{ display: "inline-flex", gap: 12, alignItems: "center" }}>
              <span title={t("match.stat.yellow", "Yellow cards")} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span className="ch-card" style={{ background: "#f5c842" }} />{st.yellow}</span>
              <span title={t("match.stat.red", "Red cards")} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span className="ch-card" style={{ background: "var(--red)" }} />{st.red}</span>
            </div>
          </Stat>
        </div>

        <div className="ph-pitches">
          <div className="ch-pitch">
            <div className="ch-lbl">{t("player.hero.position", "Position")}</div>
            <div className="ch-formation">{posLabel ?? "—"}</div>
            <FormationPitch formation={formation} color={shirt ?? undefined} only={slot} width={180} />
            <div className="ch-split" style={{ marginTop: 4 }}>{t("pages.countryClub.hero.formation", "Main formation")} {formation}</div>
          </div>
          <div className="ch-pitch">
            <div className="ch-lbl">{t("player.hero.heatmap", "Heat map")}</div>
            <div className="ch-formation">{st.minutes}′</div>
            <HeatmapPitch points={heat} width={180} label={t("player.hero.heatmap", "Heat map")} />
            <div className="ch-split" style={{ marginTop: 4 }}>{st.minutes ? t("player.hero.heatmapNote", { count: st.apps, defaultValue: "{{count}} matches" }) : t("player.noApps", "No appearances this season.")}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

PlayerHeader.propTypes = {
  iso: PropTypes.string.isRequired,
  club: PropTypes.shape({ name: PropTypes.string.isRequired }).isRequired,
  clubPath: PropTypes.string.isRequired,
  p: PropTypes.object.isRequired,
  st: PropTypes.object.isRequired,
  matches: PropTypes.array.isRequired,
  photo: PropTypes.string,
  credit: PropTypes.string,
  shirt: PropTypes.string,
  posLabel: PropTypes.string,
  star: PropTypes.node,
};

export default PlayerHeader;
