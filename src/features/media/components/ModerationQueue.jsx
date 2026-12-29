import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashAction from "../../dashboard/components/DashAction";
import { fetchMediaAssets, approveAsset, rejectAsset } from "../api/mediaApi";
import Icon from "../../../components/atoms/Icon";

/**
 * FP-64 — Cola de moderación de multimedia, contra el backend real
 * (data-ingestion-service). Lista los assets en estado PENDING de cualquier
 * entidad. Aprobar los publica (APPROVED); rechazar pide un motivo (REJECTED).
 * Solo el contenido APPROVED es visible en la plataforma pública.
 */
const ModerationQueue = () => {
  const { t } = useTranslation();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null); // id en proceso

  const [reloadToken, setReloadToken] = useState(0);
  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      try {
        const res = await fetchMediaAssets({ status: "PENDING", limit: 100, signal: controller.signal });
        if (active) setPending(res?.items ?? []);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    run();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadToken]);

  const approve = async (id) => {
    setBusy(id);
    setError(null);
    try {
      await approveAsset(id);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const reject = async (id) => {
    const reason = window.prompt("Reason for rejection (optional):");
    if (reason === null) return; // cancelado
    setBusy(id);
    setError(null);
    try {
      await rejectAsset(id, reason);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <DashSection
      id="moderation"
      title={t("sections.moderation")}
      icon="brush"
      actions={<Badge variant={pending.length ? "gold" : "green"}>{pending.length} pending</Badge>}
    >
      {error && (
        <Card><CardBody>
          <div role="alert" style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>
        </CardBody></Card>
      )}

      {loading ? (
        <Card><CardBody><div className="dash-empty">{t("common.loading", "Loading…")}</div></CardBody></Card>
      ) : pending.length === 0 ? (
        <Card><CardBody><div className="dash-empty">Nothing to moderate — queue is clear. <Icon name="🎉" size={14} /></div></CardBody></Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
          {pending.map((a) => (
            <Card key={a.id}>
              <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--card2)", borderBottom: "1px solid var(--border)", overflow: "hidden" }}>
                {a.kind === "IMAGE" && a.url
                  ? <img src={a.url} alt={a.caption || a.originalFilename} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : <span style={{ fontSize: 40 }}><Icon name={a.kind === "VIDEO" ? "video" : a.kind === "IMAGE" ? "image" : "file-text"} size={40} /></span>}
              </div>
              <CardBody>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{a.caption || a.originalFilename}</div>
                <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", marginBottom: 10 }}>
                  {a.ownerType} · {a.kind} · {a.uploadedBy || "—"}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <DashAction permission="content:moderate" variant="g" disabled={busy === a.id} onClick={() => approve(a.id)}>
                    {busy === a.id ? "…" : "Approve"}
                  </DashAction>
                  <DashAction permission="content:moderate" variant="r" disabled={busy === a.id} onClick={() => reject(a.id)}>
                    Reject
                  </DashAction>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </DashSection>
  );
};

export default ModerationQueue;
