import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon from "../../../components/atoms/Icon";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { CountryPicker, Flag } from "../../country/components/CountryBrowse";
import { useUrlParams } from "../../../lib/useUrlParams";
import { nationalityName } from "../../../lib/nationality";
import { AGENT_LICENSE_STATUSES } from "../api/agentsApi";
import { useAgentContacts, useAgents, useContactAccess } from "../hooks/useAgents";

const AGENT_FILTERS = { q: "", status: "" };
const STATUS_VARIANT = { LICENSED: "green", SUSPENDED: "gold", EXPIRED: "dim", PENDING: "blue" };

/**
 * FP-79 — Directorio público de agentes FIFA licenciados por país, con filtros
 * de país y estado de licencia. Los datos de contacto solo se piden y muestran
 * a miembros cuyo plan incluye acceso a contactos.
 */
const AgentsDirectoryPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const [{ q, status }, update] = useUrlParams(AGENT_FILTERS);
  const [iso, setIso] = useCountryFilter();

  const agentsQuery = useAgents({
    page: 1,
    limit: 200,
    name: q || undefined,
    countryCode: iso || undefined,
    licenseStatus: status || undefined,
  });
  const rows = useMemo(() => agentsQuery.data?.items ?? [], [agentsQuery.data]);
  const { hasContactAccess } = useContactAccess();
  const ids = useMemo(() => rows.map((a) => a.id), [rows]);
  const contactsQuery = useAgentContacts(ids, { enabled: hasContactAccess });
  const contacts = useMemo(
    () => Object.fromEntries((contactsQuery.data ?? []).map((c) => [c.agentId, c])),
    [contactsQuery.data],
  );

  const hasSearch = Boolean(q || status);
  const hasFilters = Boolean(q || status || iso);
  const loading = agentsQuery.isLoading;

  const statusLabel = (value) => {
    const key = `agent.status.${value}`;
    return t(key, { defaultValue: value });
  };

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("directories.agents", "Agents")}
        title={t("directories.agentsTitle", "FIFA Agents Directory")}
        subtitle={t("directories.agentsSub", "Licensed FIFA agents representing African players. Contact details for members.")}
      />
      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14, alignItems: "center" }}>
          <input
            className="dash-input"
            style={{ maxWidth: 280 }}
            aria-label={t("agent.search", "Search agents")}
            placeholder={t("agent.searchPlaceholder", "Search by name, company or licence number…")}
            value={q}
            onChange={(e) => update({ q: e.target.value })}
          />
          <CountryPicker value={iso} onChange={setIso} />
          <select
            className="dash-select"
            style={{ maxWidth: 220 }}
            aria-label={t("agent.licenseStatus", "Licence status")}
            value={status}
            onChange={(e) => update({ status: e.target.value })}
          >
            <option value="">{t("agent.allStatuses", "All licence statuses")}</option>
            {AGENT_LICENSE_STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel(s)}</option>
            ))}
          </select>
          <span className="mn" style={{ fontSize: "var(--fs-sm)" }} aria-live="polite">
            {t("agent.resultCount", { count: rows.length, defaultValue: "{{count}} agents" })}
          </span>
          {hasFilters && (
            <button
              type="button"
              className="dash-btn dash-btn-o"
              onClick={() => { update({ q: "", status: "" }); setIso(null); }}
            >
              {t("agent.clearFilters", "Clear filters")}
            </button>
          )}
        </div>

        {!hasContactAccess && rows.length > 0 && (
          <div className="dash-empty" style={{ marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Icon name="lock" size={14} />
            <span>{t("agent.contactLocked", "Contact details are available on plans with contact access.")}</span>
            <Link to="/membership" style={{ color: "var(--green)", fontWeight: 700 }}>
              {t("agent.unlockContact", "View plans")}
            </Link>
          </div>
        )}

        <Card style={{ overflowX: "auto", maxWidth: 1100 }}>
          <CardHead title={t("agent.directory", "Registered agents")} right={rows.length > 0 ? <Badge variant="blue">{rows.length}</Badge> : null} />
          <CardBody>
            {loading ? (
              <div className="dash-empty">{t("agent.loading", "Loading agents…")}</div>
            ) : agentsQuery.isError ? (
              <div className="dash-empty">{t("agent.loadError", "The agents directory is unavailable right now.")}</div>
            ) : rows.length === 0 ? (
              <div className="dash-empty">
                {hasSearch
                  ? t("agent.noResults", "No agents match these filters.")
                  : t("agent.empty", "No agents registered yet.")}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>{t("agent.name", "Name")}</th>
                    <th>{t("agent.licence", "FIFA licence")}</th>
                    <th>{t("agent.licenceNumber", "Licence No.")}</th>
                    <th>{t("agent.company", "Company")}</th>
                    <th>{t("agent.nationality", "Nationality")}</th>
                    <th className="r">{t("agent.contact", "Contact")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const natName = nationalityName(a.nationality, lang) || a.nationality || "—";
                    const contact = contacts[a.id];
                    return (
                      <tr key={a.id}>
                        <td style={{ fontWeight: 700 }}>
                          <Link to={`/agents/${String(a.countryCode || "xx").toLowerCase()}/${a.id}`} style={{ color: "var(--text)" }}>
                            {a.name}
                          </Link>
                        </td>
                        <td>
                          <Badge variant={STATUS_VARIANT[a.licenseStatus] || "dim"}>{statusLabel(a.licenseStatus)}</Badge>
                        </td>
                        <td><span className="mn">{a.licenseNumber}</span></td>
                        <td>{a.company || "—"}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <Flag iso={a.nationality} />
                            {natName}
                          </span>
                        </td>
                        <td className="r">
                          {hasContactAccess ? (
                            <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                              {contact?.email ? <a href={`mailto:${contact.email}`} style={{ color: "var(--blue)" }}>{contact.email}</a> : <span>—</span>}
                              {contact?.phone && <span className="mn" style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{contact.phone}</span>}
                            </span>
                          ) : (
                            <Link to="/membership" aria-label={t("agent.unlockContact", "View plans")} style={{ color: "var(--text3)" }}>
                              <Icon name="lock" size={14} />
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default AgentsDirectoryPage;
