import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectMediaAssets, addMediaAsset, removeMediaAsset } from "../../../app/slices/dataSlice";

const MAX_VIDEOS = 3;
const STATUS_VARIANT = { pending: "gold", approved: "green", rejected: "red" };

/**
 * FAS-017 — Subida de imágenes y hasta 3 videos por entidad. Registra el asset
 * en el store mock con estado "pending" (queda a la espera de moderación,
 * FAS-018). Formatos y escaneo antivirus son responsabilidad del backend; aquí
 * solo se valida el límite de 3 videos por entidad.
 */
const MediaManager = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const assets = useSelector(selectMediaAssets);
  const [form, setForm] = useState({ kind: "image", title: "", entity: "", url: "" });
  const [error, setError] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim() || !form.entity.trim()) {
      setError("Title and entity are required.");
      return;
    }
    if (form.kind === "video") {
      const count = assets.filter((a) => a.kind === "video" && a.entity.toLowerCase() === form.entity.trim().toLowerCase()).length;
      if (count >= MAX_VIDEOS) {
        setError(`“${form.entity.trim()}” already has ${MAX_VIDEOS} videos — the maximum per entity.`);
        return;
      }
    }
    dispatch(addMediaAsset({ ...form, title: form.title.trim(), entity: form.entity.trim(), uploadedBy: user?.email }));
    setForm({ kind: "image", title: "", entity: "", url: "" });
  };

  return (
    <DashSection id="media" title={t("sections.media")} icon="🎬">
      <Card><CardBody>
        <form onSubmit={submit} className="dash-form" noValidate>
          <DashField label="Type">
            <select className="dash-select" value={form.kind} onChange={set("kind")}>
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
          </DashField>
          <DashField label="Title"><input className="dash-input" value={form.title} onChange={set("title")} placeholder="e.g. Match highlights" /></DashField>
          <DashField label="Entity"><input className="dash-input" value={form.entity} onChange={set("entity")} placeholder="Club, player…" /></DashField>
          <DashField label="URL (optional)"><input className="dash-input" value={form.url} onChange={set("url")} placeholder="https://…" /></DashField>
          <button type="submit" className="dash-btn dash-btn-g">Upload media</button>
        </form>
        <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", marginTop: 8 }}>
          Video: MP4, WebM · Image: JPG, PNG, WebP · max {MAX_VIDEOS} videos per entity · scanned & moderated before publishing.
        </div>
        {error && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
            {error}
          </div>
        )}
      </CardBody></Card>

      <Card style={{ overflowX: "auto" }}>
        <EntityTable
          rows={assets}
          onDelete={(r) => dispatch(removeMediaAsset(r.id))}
          deletePermission="content:moderate"
          empty="No media uploaded yet."
          columns={[
            { key: "kind", label: "Type", align: "center", render: (r) => <span>{r.kind === "video" ? "🎥" : "🖼"} {r.kind}</span> },
            { key: "title", label: "Title" },
            { key: "entity", label: "Entity" },
            { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge> },
            { key: "uploadedBy", label: "By", render: (r) => <span className="mn">{r.uploadedBy}</span> },
          ]}
        />
      </Card>
    </DashSection>
  );
};

export default MediaManager;
