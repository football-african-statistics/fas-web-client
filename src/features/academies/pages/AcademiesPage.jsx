import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { ACADEMIES, sortName } from "../data/academies";

const initialOf = (a) => sortName(a).charAt(0).toUpperCase();

/**
 * Directorio de academias (`/academies`). La API no tiene academias todavía:
 * los datos son de ejemplo (data/academies.js) y la página lo indica con el
 * badge "Datos de ejemplo". Filtro por inicial, búsqueda por nombre/ciudad/país
 * y país; cada tarjeta abre la ficha (`/academies/:id`).
 */
const AcademiesPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [letter, setLetter] = useState("");
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");

  const sorted = [...ACADEMIES].sort((a, b) => sortName(a).localeCompare(sortName(b)));
  const letters = [...new Set(sorted.map(initialOf))];
  const countries = [...new Set(sorted.map((a) => a.country))].sort();
  const term = q.trim().toLowerCase();
  const rows = sorted.filter((a) =>
    (!letter || initialOf(a) === letter)
    && (!country || a.country === country)
    && (!term || [a.name, a.city, a.country].some((v) => v.toLowerCase().includes(term))));

  const pill = (active) => ({
    background: active ? "var(--green)" : "var(--card)",
    color: active ? "#000" : "var(--text2)",
    border: active ? "none" : "1px solid var(--border)",
    padding: "5px 13px", borderRadius: 6, fontSize: 11, fontWeight: active ? 800 : 700, cursor: "pointer",
  });

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("pages.academies.dirEyebrow", "Youth development")}
        title={t("pages.academies.title")}
        subtitle={t("pages.academies.dirSub", { count: ACADEMIES.length, defaultValue: "{{count}} academies · Browse alphabetically or search" })}
        badges={<Badge variant="dim" title={t("demo.hint", "Sample content until the API provides this data")}>{t("demo.badge", "Demo data")}</Badge>}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 14 }}>
          <button type="button" style={pill(!letter)} onClick={() => setLetter("")}>{t("pages.academies.all", "All")}</button>
          {letters.map((l) => (
            <button type="button" key={l} style={pill(letter === l)} onClick={() => setLetter(l)}>{l}</button>
          ))}
        </div>
      </PageHero>

      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <input className="dash-input" style={{ maxWidth: 260 }} aria-label="Search academies" placeholder={t("pages.academies.search", "Search by name, city or country…")} value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="dash-select" style={{ maxWidth: 200 }} aria-label="Country" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{t("pages.academies.allCountries", "All countries")}</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {rows.length === 0 && <div className="dash-empty">{t("pages.academies.noResults", "No academies match these filters.")}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
          {rows.map((a) => {
            const players = a.ageGroups.reduce((n, g) => n + g.count, 0);
            return (
              <Card key={a.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/academies/${a.id}`)}>
                <CardBody>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ width: 44, height: 44, borderRadius: 8, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 12, flexShrink: 0 }}>
                      {a.short}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800 }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)" }}>{a.flag} {a.city}, {a.country} · {t("pages.academies.kFounded")} {a.founded}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                    <Badge variant={a.status === "active" ? "green" : "gold"}>
                      {a.status === "active" ? t("pages.academies.active") : t("pages.academies.pending", "Pending approval")}
                    </Badge>
                    <Badge variant="blue">{players} {t("pages.academies.players")}</Badge>
                    {a.ageGroups.map((g) => <Badge key={g.g} variant="dim">{g.g}</Badge>)}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AcademiesPage;
