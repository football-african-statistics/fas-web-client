import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { findAcademy } from "../data/academies";

const GROUP_COLOR = { U19: "green", U17: "blue", U15: "gold", U13: "text2" };

/**
 * Ficha de una academia (`/academies/:id`): datos del club, categorías por
 * edad (seleccionables), staff y plantilla de la categoría elegida. Datos de
 * ejemplo (data/academies.js) hasta que la API tenga la entidad academia.
 */
const AcademyDetailPage = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const academy = findAcademy(id);
  const firstWithSquad = academy?.ageGroups.find((g) => academy.squads[g.g])?.g ?? academy?.ageGroups[0]?.g;
  const [group, setGroup] = useState(firstWithSquad);

  const back = (
    <div style={{ marginBottom: 12 }}>
      <Link to="/academies" style={{ fontSize: 12, color: "var(--blue)" }}>← {t("pages.academies.allAcademies", "All academies")}</Link>
    </div>
  );

  if (!academy) {
    return (
      <div className="wrap">
        {back}
        <div className="dash-empty">{t("pages.academies.notFound", "Academy not found.")}</div>
      </div>
    );
  }

  const squad = academy.squads[group] ?? [];
  const groupCount = academy.ageGroups.find((g) => g.g === group)?.count ?? 0;
  const left = [
    [t("pages.academies.kPresident"), academy.president],
    [t("pages.academies.kOwner"), academy.owner],
    [t("pages.academies.kDirector"), academy.director],
    [t("pages.academies.kFounded"), academy.founded],
  ];
  const right = [
    [t("pages.academies.kGround"), academy.ground],
    [t("pages.academies.kCapacity"), academy.capacity],
    [t("pages.academies.kKit"), academy.kit],
    [t("pages.academies.kWebsite"), academy.website],
  ];

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={`${academy.flag} ${academy.city}, ${academy.country}`}
        title={academy.name}
        badges={<>
          <Badge variant={academy.status === "active" ? "green" : "gold"}>
            {academy.status === "active" ? t("pages.academies.active") : t("pages.academies.pending", "Pending approval")}
          </Badge>
          <Badge variant="dim" title={t("demo.hint", "Sample content until the API provides this data")}>{t("demo.badge", "Demo data")}</Badge>
        </>}
      />

      <div className="wrap">
        {back}
        <div className="grid-2">
          <div>
            <Card>
              <CardHead title={t("pages.academies.details", "Academy details")} />
              <CardBody>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                  <div className="info-list" style={{ paddingRight: 12 }}>
                    {left.map(([k, v]) => (
                      <div className="info-row" key={k}><span className="ik">{k}</span><span className="iv">{v}</span></div>
                    ))}
                  </div>
                  <div className="info-list" style={{ paddingLeft: 12, borderLeft: "1px solid var(--border)" }}>
                    {right.map(([k, v], i) => (
                      <div className="info-row" key={k}><span className="ik">{k}</span><span className={`iv ${i === 3 ? "blue" : ""}`}>{v}</span></div>
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>{t("pages.academies.ageGroupSquads")}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                    {academy.ageGroups.map((a) => (
                      <button
                        type="button"
                        key={a.g}
                        aria-pressed={group === a.g}
                        onClick={() => setGroup(a.g)}
                        style={{ background: "var(--card2)", borderRadius: 8, padding: 10, textAlign: "center", cursor: "pointer", border: `1px solid ${group === a.g ? "var(--green)" : "var(--border)"}`, color: "inherit", font: "inherit" }}
                      >
                        <div style={{ fontFamily: "var(--head)", fontSize: 16, fontWeight: 800, color: `var(--${GROUP_COLOR[a.g] ?? "text2"})` }}>{a.g}</div>
                        <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 2 }}>{a.count} {t("pages.academies.players")}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 8 }}>{t("pages.academies.staff")}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                    {academy.staff.map(([k, v]) => (
                      <div className="info-row" key={k}><span className="ik">{k}</span><span className="iv" style={{ fontSize: 11 }}>{v}</span></div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHead
              title={t("pages.academies.squadOf", { group, defaultValue: "{{group}} Squad" })}
              right={<Badge variant="gold">2025/26</Badge>}
            />
            {squad.length === 0 ? (
              <div className="dash-empty">
                {t("pages.academies.noSquad", { count: groupCount, defaultValue: "{{count}} players registered · squad list not published yet." })}
              </div>
            ) : (
              <div style={{ padding: "0 0 2px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "36px 1fr 70px 44px", gap: 0, padding: "7px 14px", fontSize: 9, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", borderBottom: "1px solid var(--border)" }}>
                  <div>#</div><div>{t("pages.academies.thPlayerName")}</div><div>{t("pages.academies.thPosition")}</div><div className="c">{t("pages.academies.thAge")}</div>
                </div>
                {squad.map((p) => (
                  <div key={p.n} className="player-row" style={{ display: "grid", gridTemplateColumns: "36px 1fr 70px 44px", padding: "9px 14px", borderBottom: "1px solid rgba(22,37,62,.3)" }}>
                    <span className={`pr-num ${p.star ? "green" : ""}`}>{p.n}</span>
                    <div className={`pr-name ${p.star ? "green" : ""}`}>{p.name}{p.star ? " ★" : ""}</div>
                    <span className="pr-pos">{p.pos}</span>
                    <span style={{ textAlign: "center", fontFamily: "var(--mono)", fontSize: 11, color: "var(--text3)" }}>{p.age}</span>
                  </div>
                ))}
                <div style={{ padding: "8px 14px", fontSize: 10, color: "var(--text3)", borderTop: "1px solid var(--border)" }}>
                  {t("pages.academies.shownOf", { shown: squad.length, total: groupCount, defaultValue: "{{shown}} of {{total}} players shown" })}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AcademyDetailPage;
