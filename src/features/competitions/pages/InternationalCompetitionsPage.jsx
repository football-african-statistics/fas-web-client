import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import { TeamLink } from "../components/IntlParts";
import { intlCompetition, pickEdition, NATIONAL_GROUPS, CLUB_GROUPS } from "../data/international";

/**
 * Competiciones internacionales en mosaico, en dos pestañas con su propio
 * título: selecciones (`/international` o `?kind=national`) y clubes
 * (`?kind=club`; la antigua `/club-international` redirige aquí). Las de
 * selecciones, agrupadas por tipo (NATIONAL_GROUPS); las de clubes, masculinas
 * y femeninas (CLUB_GROUPS). Cada una con la edición en curso y la tabla de campeones de las últimas ediciones.
 * La pestaña "Todas" se quitó el 2026-10-20.
 */
const InternationalCompetitionsPage = ({ kind: kindProp = null }) => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const kind = kindProp ?? (params.get("kind") === "club" ? "club" : "national");
  const sections = (kind === "national"
    ? NATIONAL_GROUPS.map((g) => ({ id: g.id, title: t(`intlComp.type.${g.id}`), codes: g.codes }))
    : CLUB_GROUPS.map((g) => ({ id: g.id, title: t(`intlComp.type.${g.id}`), codes: g.codes }))
  ).map((s) => ({ ...s, comps: s.codes.map(intlCompetition).filter(Boolean) }));
  const champions = sections.flatMap((s) => s.comps).flatMap((c) => c.editions.filter((e) => e.champion).map((e) => ({ c, e })));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow="🌍 CAF · FIFA"
        title={kind === "club" ? t("intlComp.clubTitle", "Club international competitions") : t("intlComp.nationalTitle", "National team international competitions")}
        subtitle={kind === "club" ? t("intlComp.clubSub", "CAF Champions League and Confederation Cup: groups, results and champions.") : t("intlComp.nationalSub", "AFCON, qualifiers, CHAN and WAFCON: groups, results, knockout rounds and champions.")}
      />
      <div className="wrap" style={{ display: "grid", gap: 20 }}>
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[["national", t("intlComp.nationalTeams", "National teams")], ["club", t("intlComp.clubs", "Clubs")]].map(([k, label]) => (
            <Link key={k} role="tab" aria-selected={kind === k} to={`/international?kind=${k}`} className={`dash-btn ${kind === k ? "dash-btn-g" : "dash-btn-o"}`} style={{ textDecoration: "none" }}>{label}</Link>
          ))}
        </div>
        {sections.map((s) => (
          <section key={s.id}>
            {s.title && <div className="ch-lbl" style={{ marginBottom: 10 }}>{s.title}</div>}
            <CrestGrid>
              {s.comps.map((c) => {
                const e = pickEdition(c);
                return (
                  <CrestTile
                    key={c.code}
                    to={`/international/${c.code}`}
                    src={c.logo}
                    name={c.gender === "women" && !/women/i.test(c.short) ? `${c.short} · ${t("intlComp.women", "Women")}` : c.short}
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
