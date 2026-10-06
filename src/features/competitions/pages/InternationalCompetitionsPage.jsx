import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { TeamLink } from "../components/IntlParts";
import { intlCompetition, pickEdition, NATIONAL_CODES, CLUB_CODES } from "../data/international";

/**
 * Competiciones internacionales en mosaico (`/international`; `?kind=club` o
 * `?kind=national` para ver solo las de clubes o de selecciones; la antigua
 * `/club-international` redirige aquí), con la edición en curso de cada una y
 * la tabla de campeones de las últimas ediciones.
 */
const InternationalCompetitionsPage = ({ kind: kindProp = null }) => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const kind = kindProp ?? (["club", "national"].includes(params.get("kind")) ? params.get("kind") : null);
  const sections = [
    ...(kind !== "club" ? [{ id: "national", title: t("intlComp.nationalTeams", "National teams"), codes: NATIONAL_CODES }] : []),
    ...(kind !== "national" ? [{ id: "club", title: t("intlComp.clubs", "Clubs"), codes: CLUB_CODES }] : []),
  ].map((s) => ({ ...s, comps: s.codes.map(intlCompetition).filter(Boolean) }));
  const champions = sections.flatMap((s) => s.comps).flatMap((c) => c.editions.filter((e) => e.champion).map((e) => ({ c, e })));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow="🌍 CAF · FIFA"
        title={kind === "club" ? t("intlComp.clubTitle", "Club international competitions") : t("comp.intl.title", "International Competitions")}
        subtitle={kind === "club" ? t("intlComp.clubSub", "CAF Champions League and Confederation Cup: groups, results and champions.") : t("intlComp.sub", "National teams and clubs: groups, results, knockout rounds and champions.")}
      />
      <div className="wrap" style={{ display: "grid", gap: 20 }}>
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[[null, t("intlComp.allKinds", "All")], ["national", t("intlComp.nationalTeams", "National teams")], ["club", t("intlComp.clubs", "Clubs")]].map(([k, label]) => (
            <Link key={k ?? "all"} role="tab" aria-selected={kind === k} to={k ? `/international?kind=${k}` : "/international"} className={`dash-btn ${kind === k ? "dash-btn-g" : "dash-btn-o"}`} style={{ textDecoration: "none" }}>{label}</Link>
          ))}
        </div>
        {sections.map((s) => (
          <section key={s.id}>
            <div className="ch-lbl" style={{ marginBottom: 10 }}>{s.title}</div>
            <CrestGrid>
              {s.comps.map((c) => {
                const e = pickEdition(c);
                return (
                  <CrestTile
                    key={c.code}
                    to={`/international/${c.code}`}
                    src={c.logo}
                    name={c.gender === "women" ? `${c.short} · ${t("intlComp.women", "Women")}` : c.short}
                    caption={e?.label}
                    title={c.name}
                  />
                );
              })}
            </CrestGrid>
          </section>
        ))}

        {champions.length > 0 && (
          <Card>
            <CardHead title={`🏆 ${t("intlComp.latestChampions", "Latest champions")}`} />
            <table>
              <thead>
                <tr><th>{t("intlComp.competition", "Competition")}</th><th className="c">{t("intlComp.edition", "Edition")}</th><th>{t("intlComp.champion", "Champion")}</th><th>{t("intlComp.runnerUp", "Runner-up")}</th></tr>
              </thead>
              <tbody>
                {champions.map(({ c, e }) => (
                  <tr key={`${c.code}-${e.season}`}>
                    <td style={{ fontWeight: 700 }}>{c.short}</td>
                    <td className="c mn">{e.label}</td>
                    <td><TeamLink team={e.champion} gender={c.gender} strong /></td>
                    <td>{e.runnerUp ? <TeamLink team={e.runnerUp} gender={c.gender} /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
};

InternationalCompetitionsPage.propTypes = { kind: PropTypes.oneOf(["national", "club"]) };

export default InternationalCompetitionsPage;
