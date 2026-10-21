import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { nationalityName } from "../../../lib/nationality";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import NationalCrest from "../components/NationalCrest";
import { teamOf, coachOfTeam } from "../data/teams";

/**
 * Seleccionadores (`/national-coaches`): el entrenador de cada una de las 54
 * selecciones, masculina o femenina (`?gender=women`), con su ranking FIFA.
 * Cada fila abre la ficha de la selección.
 */
const NationalCoachesPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  const gender = params.get("gender") === "women" ? "women" : "men";
  const teamPath = (iso) => `/national-teams/${iso}${gender === "women" ? "?gender=women" : ""}`;
  const rows = AFRICA_COUNTRY_LIST
    .map((c) => ({ c, team: teamOf(c.iso, gender) }))
    .filter((x) => x.team)
    .map((x) => ({ ...x, coach: coachOfTeam(x.team), name: nationalityName(x.c.iso, lang) ?? x.c.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("natCoaches.eyebrow", "National teams")}
        title={`🧑‍💼 ${t("natCoaches.title", "National team coaches")}`}
        subtitle={t("natCoaches.sub", "The head coach of each African national team.")}
      />
      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {["men", "women"].map((g) => (
            <button key={g} type="button" role="tab" aria-selected={gender === g} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setParams(g === "women" ? { gender: "women" } : {}, { replace: true })}>
              {t(`nationalTeams.gender.${g}`)}
            </button>
          ))}
        </div>
        <Card style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("natCoaches.team", "National team")}</th>
                <th>{t("natCoaches.coach", "Coach")}</th>
                <th className="c">{t("natCoaches.ranking", "FIFA ranking")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, team, coach, name }) => (
                <tr key={c.iso}>
                  <td>
                    <Link to={teamPath(c.iso)} style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text)", fontWeight: 700 }}>
                      <NationalCrest iso={c.iso} gender={gender} size={22} />{name}
                    </Link>
                  </td>
                  <td>
                    {coach
                      ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{coach.name}{coach.interim && <Badge variant="gold">{t("pages.countryClub.interim", "Interim")}</Badge>}</span>
                      : <span className="dim">{t("natCoaches.vacant", "Vacant")}</span>}
                  </td>
                  <td className="c mn">{team.ranking?.current?.value ? `#${team.ranking.current.value}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
};

export default NationalCoachesPage;
