import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashAction from "../../dashboard/components/DashAction";
import { selectPendingMedia, setMediaStatus } from "../../../app/slices/dataSlice";

/**
 * FAS-018 — Cola de moderación de multimedia. Solo el contenido aprobado es
 * visible en la plataforma pública. Aprobar publica; rechazar pide un motivo.
 * Contra el store mock (dataSlice.mediaAssets).
 */
const ModerationQueue = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const pending = useSelector(selectPendingMedia);

  const reject = (id) => {
    const reason = window.prompt("Reason for rejection:");
    if (reason === null) return; // cancelado
    dispatch(setMediaStatus({ id, status: "rejected", reason }));
  };

  return (
    <DashSection
      id="moderation"
      title={t("sections.moderation")}
      icon="🧹"
      actions={<Badge variant={pending.length ? "gold" : "green"}>{pending.length} pending</Badge>}
    >
      {pending.length === 0 ? (
        <Card><CardBody><div className="dash-empty">Nothing to moderate — queue is clear. 🎉</div></CardBody></Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
          {pending.map((a) => (
            <Card key={a.id}>
              <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, background: "var(--card2)", borderBottom: "1px solid var(--border)" }}>
                {a.kind === "video" ? "🎥" : "🖼"}
              </div>
              <CardBody>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{a.title}</div>
                <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", marginBottom: 10 }}>{a.entity} · {a.kind} · {a.uploadedBy}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <DashAction permission="content:moderate" variant="g" onClick={() => dispatch(setMediaStatus({ id: a.id, status: "approved" }))}>Approve</DashAction>
                  <DashAction permission="content:moderate" variant="r" onClick={() => reject(a.id)}>Reject</DashAction>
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
