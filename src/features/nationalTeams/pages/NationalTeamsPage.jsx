import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import Badge from "../../../components/atoms/Badge";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { CountryPicker } from "../../country/components/CountryBrowse";
import { NATIONAL_TEAMS, GENDERS, teamOf, competitionOf, nationalCrestOf, nationalCrestUrl, nationalBadgeUrl, AFCON_RE, WORLD_CUP_RE } from "../data/teams";

/** "best (years)" del palmarés en una línea corta. */
const compSummary = (c) => (c ? [c.appearances?.count != null ? `${c.appearances.count}×` : null, c.best].filter(Boolean).join(" · ") : null);

/**
 * Selecciones nacionales por país (`/national-teams`): masculina o femenina
 * (`?gender=`), filtro por país (`?country=`), en mosaico de escudos ordenado
 * por ranking FIFA (apodo, seleccionador y palmarés en el texto emergente).
 * Datos de Wikipedia (data/nationalTeams.json); los países sin artículo de
 * selección aparecen como pendientes.
 */
const NationalTeamsPage = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const gender = params.get("gender") === "women" ? "women" : "men";
  const [iso, setIso] = useCountryFilter();
  const setGender = (g) => { const p = new URLSearchParams(params); if (g === "men") p.delete("gender"); else p.set("gender", g); setParams(p, { replace: true }); };

  const counts = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.iso, teamOf(c.iso, gender) ? 1 : 0]));
  const rows = AFRICA_COUNTRY_LIST
    .filter((c) => !iso || c.iso === iso)
    .map((c) => ({ c, team: teamOf(c.iso, gender) }))
    .sort((a, b) => (a.team?.ranking.current?.value ?? 999) - (b.team?.ranking.current?.value ?? 999) || a.c.name.localeCompare(b.c.name));
  const available = Object.values(NATIONAL_TEAMS).filter((x) => x[gender]).length;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("nationalTeams.eyebrow", "National teams")}
        title={`🏳️ ${t("nationalTeams.title", "National teams by country")}`}
        subtitle={t("nationalTeams.sub", { count: available, defaultValue: "{{count}} national teams · nickname, coach, FIFA ranking, records and current squad" })}
      />
      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
          <div role="tablist" style={{ display: "flex", gap: 6 }}>
            {GENDERS.map((g) => (
              <button key={g} type="button" role="tab" aria-selected={gender === g} className={`dash-btn ${gender === g ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setGender(g)}>
                {t(`nationalTeams.gender.${g}`)}
              </button>
            ))}
          </div>
          <CountryPicker value={iso} onChange={setIso} counts={counts} />
        </div>

        <Card>
          <CardHead title={t(`nationalTeams.gender.${gender}`)} right={<Badge variant="green">{available}</Badge>} />
          <CardBody>
            <CrestGrid>
              {rows.map(({ c, team }) => (
                <CrestTile
                  key={c.iso}
                  to={team ? `/national-teams/${c.iso}${gender === "women" ? "?gender=women" : ""}` : undefined}
                  src={nationalCrestOf(c.iso, gender) ? nationalCrestUrl(c.iso, gender) : nationalBadgeUrl(c.iso)}
                  name={c.name}
                  caption={team ? (team.ranking.current ? `FIFA #${team.ranking.current.value}` : "FIFA —") : t("pages.country.pending")}
                  title={[c.name, team?.nickname, team?.coach && `${t("nationalTeams.coach", "Head coach")}: ${team.coach}`, compSummary(competitionOf(team, AFCON_RE)) && `${t("nationalTeams.afcon", "Africa Cup of Nations")}: ${compSummary(competitionOf(team, AFCON_RE))}`, compSummary(competitionOf(team, WORLD_CUP_RE)) && `${t("nationalTeams.worldCup", "World Cup")}: ${compSummary(competitionOf(team, WORLD_CUP_RE))}`].filter(Boolean).join(" · ")}
                  dim={!team}
                />
              ))}
            </CrestGrid>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default NationalTeamsPage;
