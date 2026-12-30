import PropTypes from "prop-types";
import NameTail from "../../../components/atoms/NameTail";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ClubCrest from "./ClubCrest";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { clubSummary, mainFormationOf, pitchDots, PITCH } from "../data/clubMatches";
import { IconText } from "../../../components/atoms/Icon";

const TREND = {
  W: { bg: "var(--green)", icon: "✓" },
  D: { bg: "var(--text3)", icon: "–" },
  L: { bg: "var(--red)", icon: "✕" },
};

/** Campo horizontal (105 × 68, portería propia a la izquierda); `children` se dibuja encima. */
export const PitchBase = ({ width = 190, label, children }) => (
  <svg viewBox={`0 0 ${PITCH.W} ${PITCH.H}`} width={width} role="img" aria-label={label} style={{ display: "block", borderRadius: 4 }}>
    {Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 15} y="0" width="15" height={PITCH.H} fill={i % 2 ? "#5aa55e" : "#4f9a53"} />)}
    {children}
    <g fill="none" stroke="rgba(255,255,255,.85)" strokeWidth=".5">
      <rect x="1" y="1" width={PITCH.W - 2} height={PITCH.H - 2} />
      <line x1={PITCH.W / 2} y1="1" x2={PITCH.W / 2} y2={PITCH.H - 1} />
      <circle cx={PITCH.W / 2} cy={PITCH.H / 2} r="9" />
      <rect x="1" y="14" width="16" height="40" /><rect x="1" y="25" width="6" height="18" />
      <rect x={PITCH.W - 17} y="14" width="16" height="40" /><rect x={PITCH.W - 7} y="25" width="6" height="18" />
    </g>
  </svg>
);
PitchBase.propTypes = { width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]), label: PropTypes.string, children: PropTypes.node };

/**
 * Jugadores del sistema sobre el campo. `only`: índice del único punto a
 * mostrar (la posición de un jugador en su ficha).
 */
export const FormationPitch = ({ formation, color = "#e63946", width = 190, only = null }) => (
  <PitchBase width={width} label={formation}>
    {pitchDots(formation).map((d, i) => (only == null || i === only
      ? <circle key={i} cx={d.x} cy={d.y} r={only == null ? 2.6 : 4} fill={color} stroke={only == null ? "rgba(0,0,0,.35)" : "#fff"} strokeWidth={only == null ? 0.4 : 0.9} />
      : null))}
  </PitchBase>
);

FormationPitch.propTypes = { formation: PropTypes.string.isRequired, color: PropTypes.string, width: PropTypes.number, only: PropTypes.number };


const Stat = ({ label, children }) => (
  <div className="ch-stat">
    <div className="ch-lbl">{label}</div>
    {children}
  </div>
);
Stat.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * Cabecera de la ficha de un club: escudo, nombre y liga; partidos jugados,
 * racha de los 5 últimos, goles, victorias/empates/derrotas (casa - fuera) y
 * sistema principal sobre el campo. Todo sale de sus partidos
 * (clubMatchesFrom: reales de ESPN o generados cuadrando con la
 * clasificación), así coincide con la clasificación y la lista de resultados.
 * `status`: "loading" o "error" mientras no hay partidos que contar: en vez de
 * ceros (que parecerían datos reales) se muestra el mensaje y "Reintentar".
 */
const ClubHeader = ({ iso, club, matches, matchPath, leaguePath, shirt, category, star, status, onRetry }) => {
  const { t } = useTranslation();
  const s = clubSummary(club.name, matches);
  const { formation } = mainFormationOf(club.name, matches);
  const diff = s.gf - s.ga;
  const split = (x) => <div className="ch-split" title={t("pages.countryClub.hero.homeAway", "Home - away")}>({x.home} - {x.away})</div>;
  const outcome = { W: t("pages.countryClub.hero.win", "Win"), D: t("pages.countryClub.hero.draw", "Draw"), L: t("pages.countryClub.hero.loss", "Loss") };

  return (
    <div className="club-hero ch-hero">
      <div className="ch-inner">
        <div className="ch-id">
          <ClubCrest iso={iso} name={club.name} size={76} />
          <div className="ch-name"><NameTail name={club.name}>{star}</NameTail></div>
          <Link to={leaguePath} className="ch-league">{club.league.name}</Link>
          {category && <span className="badge bdim" style={{ marginTop: 2 }}>{category}</span>}
        </div>

        {status ? (
          <div className="ch-stats" style={{ display: "block", alignSelf: "center" }}>
            {status === "loading" ? <StatusMessage kind="loading" /> : (
              <StatusMessage
                kind="error"
                onRetry={onRetry}
                title={t("status.clubStatsTitle", "This club's results couldn't be loaded")}
                detail={t("status.clubStatsDetail", "The matches, form and goals will appear here when the league data loads. Try again in a few seconds.")}
              />
            )}
          </div>
        ) : (
        <div className="ch-stats">
          <Stat label={t("pages.countryClub.hero.played", "Matches played")}><div className="ch-big">{s.played}</div></Stat>
          <Stat label={t("pages.countryClub.hero.trend", "Form")}>
            <div className="ch-trend">
              {s.trend.length ? s.trend.map(({ o, m }) => (
                <Link key={m.id} to={matchPath(m)} title={`${outcome[o]} · ${m.home.team} ${m.home.score}–${m.away.score} ${m.away.team}`} style={{ background: TREND[o].bg }} aria-label={outcome[o]}>
                  <IconText text={TREND[o].icon} size={13} />
                </Link>
              )) : "—"}
            </div>
          </Stat>
          <Stat label={t("pages.countryClub.hero.goals", "Goals")}>
            <div className="ch-big">{s.gf} - {s.ga} <span style={{ color: diff > 0 ? "var(--green)" : diff < 0 ? "var(--red)" : "var(--text3)" }}>({diff > 0 ? "+" : ""}{diff})</span></div>
          </Stat>
          <Stat label={t("pages.countryClub.hero.wins", "Wins")}><div className="ch-big" style={{ color: "var(--green)" }}>{s.w.total}</div>{split(s.w)}</Stat>
          <Stat label={t("pages.countryClub.hero.draws", "Draws")}><div className="ch-big" style={{ color: "var(--text2)" }}>{s.d.total}</div>{split(s.d)}</Stat>
          <Stat label={t("pages.countryClub.hero.losses", "Losses")}><div className="ch-big" style={{ color: "var(--red)" }}>{s.l.total}</div>{split(s.l)}</Stat>
        </div>
        )}

        {!status && <div className="ch-pitch">
          <div className="ch-lbl">{t("pages.countryClub.hero.formation", "Main formation")}</div>
          <div className="ch-formation">{formation}</div>
          <FormationPitch formation={formation} color={shirt ?? undefined} />
        </div>}
      </div>
    </div>
  );
};

ClubHeader.propTypes = {
  iso: PropTypes.string.isRequired,
  club: PropTypes.shape({ name: PropTypes.string.isRequired, league: PropTypes.shape({ name: PropTypes.string.isRequired }).isRequired }).isRequired,
  matches: PropTypes.array.isRequired,
  matchPath: PropTypes.func.isRequired,
  leaguePath: PropTypes.string.isRequired,
  shirt: PropTypes.string,
  category: PropTypes.string,
  star: PropTypes.node,
  status: PropTypes.oneOf(["loading", "error"]),
  onRetry: PropTypes.func,
};

export default ClubHeader;
