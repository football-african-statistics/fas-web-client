import DateFieldInput from "../../../components/molecules/DateFieldInput";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Pagination from "../../../components/molecules/Pagination";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { useAuth } from "../../auth/hooks/useAuth";
import { PERMISSIONS, roleHasPermission } from "../../auth/config/roles";
import { useAuditLogs } from "../../auth/hooks/useAuthApi";
import { toDateTime, formatDayMonthYear } from "../../../lib/dateTime";
import PropTypes from "prop-types";

const PAGE_SIZE = 25;
const OUTCOMES = ["SUCCESS", "DENIED", "ERROR"];
const EMPTY_FILTERS = {
  actorSub: "",
  action: "",
  entityType: "",
  entityId: "",
  countryCode: "",
  competitionId: "",
  outcome: "",
  from: "",
  to: "",
};

const outcomeVariant = (outcome) => {
  if (outcome === "SUCCESS") return "green";
  if (outcome === "DENIED") return "gold";
  return "red";
};

/** ISO → "DD/MM/YYYY HH:mm" (mismo formato de fecha en todo el panel). */
const formatTimestamp = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  const day = formatDayMonthYear(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Payload JSON en una fila colapsable; evita volcar objetos grandes por defecto. */
const PayloadCell = ({ payload }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (payload == null) return <span className="mn">—</span>;

  let text;
  try {
    text = JSON.stringify(payload, null, 2);
  } catch {
    text = String(payload);
  }

  return (
    <div>
      <button
        type="button"
        className="dash-btn dash-btn-o"
        style={{ padding: "2px 8px", fontSize: 11 }}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? t("audit.hidePayload", "Hide payload") : t("audit.showPayload", "Show payload")}
      </button>
      {open && (
        <pre
          style={{
            margin: "8px 0 0",
            padding: 10,
            maxWidth: 520,
            maxHeight: 280,
            overflow: "auto",
            borderRadius: 6,
            background: "var(--bg2)",
            fontSize: 11,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {text}
        </pre>
      )}
    </div>
  );
};

/**
 * Log de auditoría append-only (FP-69). Solo SUPER_ADMIN/ADMIN/OPERATOR pueden
 * consultarlo; los filtros y la paginación se delegan a la query auditLogs.
 */
PayloadCell.propTypes = {
  payload: PropTypes.oneOfType([PropTypes.object, PropTypes.array, PropTypes.string]),
};

const AuditLogAdmin = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const canRead = roleHasPermission(role, PERMISSIONS.AUDIT_READ)
    || roleHasPermission(role, PERMISSIONS.AUDIT_VIEW);

  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const logs = useAuditLogs({
    page,
    limit: PAGE_SIZE,
    actorSub: filters.actorSub.trim() || undefined,
    action: filters.action.trim() || undefined,
    entityType: filters.entityType.trim() || undefined,
    entityId: filters.entityId.trim() || undefined,
    outcome: filters.outcome || undefined,
    countryCode: filters.countryCode.trim().toUpperCase() || undefined,
    competitionId: filters.competitionId.trim() || undefined,
    from: toDateTime(filters.from),
    // Include the whole selected day, not just its first millisecond.
    to: filters.to ? `${filters.to}T23:59:59.999Z` : undefined,
  }, { enabled: canRead });

  if (!canRead) {
    return (
      <DashSection id="audit-logs" title={t("sections.auditLogs", "Audit Log")} icon="scroll-text">
        <Card>
          <div className="dash-empty" style={{ color: "var(--red)" }}>
            {t("audit.forbidden", "You do not have permission to view the audit log.")}
          </div>
        </Card>
      </DashSection>
    );
  }

  const data = logs.data;
  const rows = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / (data.limit || PAGE_SIZE))) : 1;

  const set = (key) => (event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }));

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setFilters(draft);
  };

  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  return (
    <DashSection id="audit-logs" title={t("sections.auditLogs", "Audit Log")} icon="scroll-text">
      <Card>
        <form className="dash-form" onSubmit={applyFilters} style={{ padding: 12 }}>
          <DashField label={t("audit.actorSub", "Actor sub")}>
            <input className="dash-input" value={draft.actorSub} onChange={set("actorSub")} />
          </DashField>
          <DashField label={t("audit.action", "Action")}>
            <input className="dash-input" value={draft.action} onChange={set("action")} placeholder="editor_scope.assigned" />
          </DashField>
          <DashField label={t("audit.entityType", "Entity type")}>
            <input className="dash-input" value={draft.entityType} onChange={set("entityType")} placeholder="user_scope" />
          </DashField>
          <DashField label={t("audit.entityId", "Entity ID")}>
            <input className="dash-input" value={draft.entityId} onChange={set("entityId")} />
          </DashField>
          <DashField label={t("audit.country", "Country")}>
            <input className="dash-input" value={draft.countryCode} maxLength={2} placeholder="MA" onChange={set("countryCode")} />
          </DashField>
          <DashField label={t("audit.competition", "Competition ID")}>
            <input className="dash-input" value={draft.competitionId} onChange={set("competitionId")} />
          </DashField>
          <DashField label={t("audit.outcome", "Outcome")}>
            <select className="dash-select" value={draft.outcome} onChange={set("outcome")}>
              <option value="">{t("audit.allOutcomes", "All outcomes")}</option>
              {OUTCOMES.map((outcome) => <option key={outcome} value={outcome}>{outcome}</option>)}
            </select>
          </DashField>
          <DashField label={t("audit.from", "From")}>
            <DateFieldInput value={draft.from} max={draft.to || undefined} onChange={set("from")} />
          </DashField>
          <DashField label={t("audit.to", "To")}>
            <DateFieldInput value={draft.to} min={draft.from || undefined} onChange={set("to")} />
          </DashField>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <DashAction type="submit">{t("actions.applyFilters", "Apply filters")}</DashAction>
            <DashAction type="button" variant="o" onClick={clearFilters}>
              {t("actions.clearFilters", "Clear filters")}
            </DashAction>
            {data && (
              <span style={{ fontSize: 12, color: "var(--text3)" }}>
                {t("audit.total", "{{total}} event(s)", { total: data.total })}
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card style={{ overflowX: "auto", marginTop: 12 }}>
        {logs.isLoading ? (
          <div className="dash-empty">{t("common.loading", "Loading…")}</div>
        ) : logs.isError ? (
          <div className="dash-empty" style={{ color: "var(--red)" }}>{logs.error?.message}</div>
        ) : rows.length === 0 ? (
          <div className="dash-empty">{t("audit.empty", "No audit events match these filters.")}</div>
        ) : (
          <table style={{ minWidth: 1080 }}>
            <thead>
              <tr>
                <th>{t("audit.when", "When")}</th>
                <th>{t("audit.actor", "Actor")}</th>
                <th>{t("audit.action", "Action")}</th>
                <th>{t("audit.entity", "Entity")}</th>
                <th>{t("audit.scope", "Scope")}</th>
                <th>{t("audit.outcome", "Outcome")}</th>
                <th>{t("audit.payload", "Payload")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td className="mn" style={{ whiteSpace: "nowrap" }}>{formatTimestamp(item.createdAt)}</td>
                  <td>
                    <div>{item.actorEmail ?? item.actorSub}</div>
                    <div className="mn" style={{ fontSize: 11, color: "var(--text3)" }}>
                      {item.actorRole} · {item.serviceName}
                    </div>
                  </td>
                  <td><span className="mn">{item.action}</span></td>
                  <td>
                    <div>{item.entityType ?? "—"}</div>
                    <div className="mn" style={{ fontSize: 11, color: "var(--text3)" }}>{item.entityId ?? ""}</div>
                  </td>
                  <td className="mn">
                    {item.countryCode ?? "—"}
                    {item.competitionId ? <div style={{ fontSize: 11 }}>{item.competitionId}</div> : null}
                  </td>
                  <td>
                    <Badge variant={outcomeVariant(item.outcome)}>{item.outcome}</Badge>
                    {item.errorMessage && (
                      <div style={{ fontSize: 11, color: "var(--red)", marginTop: 4 }}>{item.errorMessage}</div>
                    )}
                  </td>
                  <td><PayloadCell payload={item.payloadJson} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {totalPages > 1 && (
        <div
          className="table-controls table-controls-bottom"
          style={{ justifyContent: "flex-end", fontSize: 12, color: "var(--text2)" }}
        >
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            previousLabel={t("common.previous", "Prev")}
            nextLabel={t("common.next", "Next")}
          />
          <span className="mn">{page} / {totalPages}</span>
        </div>
      )}
    </DashSection>
  );
};

export default AuditLogAdmin;