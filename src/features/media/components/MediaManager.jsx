import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import {
  uploadMedia,
  fetchMediaAssets,
  deleteAsset,
  startTranscode,
  syncTranscode,
} from "../api/mediaApi";
import { SELECTABLE_OWNER_TYPES } from "../api/ownerSearchApi";
import EntityFilterPicker from "./EntityFilterPicker";
import VideoModal from "./VideoModal";
import ConfirmModal from "./ConfirmModal";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useMediaStatus } from "../hooks/useMediaStatus";
import { IconText } from "../../../components/atoms/Icon";

const MAX_VIDEOS = 3;
const STATUS_VARIANT = { PENDING: "gold", CLEAN: "blue", APPROVED: "green", REJECTED: "red", INFECTED: "red" };
const TRANSCODE_VARIANT = { NONE: "gray", UPLOADED: "gold", TRANSCODING: "gold", READY: "green", FAILED: "red" };
const AV_VARIANT = { PENDING: "gold", CLEAN: "green", INFECTED: "red", ERROR: "gold" };
const AV_LABEL = { PENDING: "⏳ Scanning", CLEAN: "✓ Clean", INFECTED: "⚠ Threat", ERROR: "AV error" };

const isVideo = (type) => (type || "").startsWith("video/");

/**
 * FP-63 — Subida de imágenes y videos a una entidad, contra el backend real
 * (data-ingestion-service). Flujo: requestUpload → PUT a S3 → createAsset.
 * El admin elige el tipo de entidad (ownerType) y pega su ID (ownerId).
 * Límite de 3 videos por entidad validado en la UI; el escaneo antivirus y la
 * moderación son responsabilidad del backend (FP-64/FP-76).
 */
const MediaManager = () => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ ownerType: SELECTABLE_OWNER_TYPES[0], ownerId: "", ownerLabel: "", caption: "" });
  const [file, setFile] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [syncingId, setSyncingId] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Carga los assets de la entidad seleccionada. `token` permite forzar un
  // refresco (tras subir/borrar) sin cambiar los filtros.
  const [reloadToken, setReloadToken] = useState(0);
  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    const ownerId = form.ownerId.trim();
    let active = true;
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      try {
        // Sin entidad seleccionada → lista TODO lo subido (sin filtros).
        // Con entidad → filtra por ese owner. El backend devuelve todo cuando
        // no se pasan ownerType/ownerId.
        const filters = ownerId
          ? { ownerType: form.ownerType, ownerId }
          : {};
        const res = await fetchMediaAssets({ ...filters, limit: 100, signal: controller.signal });
        if (active) setAssets(res?.items ?? []);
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
  }, [form.ownerType, form.ownerId, reloadToken]);

  // Tiempo real (WebSocket): refresca la lista al instante cuando el backend
  // emite un cambio de estado de media (moderación/antivirus/transcode). Se
  // suscribe por owner si hay entidad seleccionada, o de forma global si no.
  useMediaStatus({
    ownerType: form.ownerId.trim() ? form.ownerType : undefined,
    ownerId: form.ownerId.trim() || undefined,
    onChange: reload,
  });

  // Fallback por si el WebSocket no está disponible: auto-refresco mientras
  // haya assets en un estado transitorio del backend (escaneo antivirus en
  // curso o transcodificación activa). Se detiene cuando todo queda resuelto.
  // Los videos en TRANSCODING se sincronizan con MediaConvert
  // (mediaAssetSyncTranscode): releer la lista no basta para que pasen a READY.
  useEffect(() => {
    const transitioning = assets.some(
      (a) =>
        a.avStatus === "PENDING" ||
        (a.kind === "VIDEO" &&
          a.avStatus === "CLEAN" &&
          ["UPLOADED", "TRANSCODING"].includes(a.transcodeStatus)),
    );
    if (!transitioning) return undefined;
    const transcoding = assets.filter((a) => a.kind === "VIDEO" && a.transcodeStatus === "TRANSCODING");
    const id = setInterval(async () => {
      // Errores silenciosos: es un sondeo de fondo; el botón "Check status" sí los muestra.
      await Promise.allSettled(transcoding.map((a) => syncTranscode(a.id)));
      reload();
    }, 8000);
    return () => clearInterval(id);
  }, [assets, reload]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!form.ownerId.trim()) {
      setError("Select an entity first (search by name, or paste its ID).");
      return;
    }
    if (!file) {
      setError("Select a file to upload.");
      return;
    }
    if (isVideo(file.type)) {
      const count = assets.filter((a) => a.kind === "VIDEO").length;
      if (count >= MAX_VIDEOS) {
        setError(`This entity already has ${MAX_VIDEOS} videos — the maximum.`);
        return;
      }
    }

    setUploading(true);
    setProgress(0);
    try {
      await uploadMedia(
        { ownerType: form.ownerType, ownerId: form.ownerId.trim(), file, caption: form.caption },
        setProgress,
      );
      setNotice(`Uploaded “${file.name}”.`);
      setFile(null);
      setForm((f) => ({ ...f, caption: "" }));
      reload();
    } catch (e2) {
      setError(e2.message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  // El botón Remove solo abre el modal de confirmación; el borrado real ocurre
  // al confirmar (confirmDelete), con estado de loading.
  const onDelete = (row) => {
    setError(null);
    setDeleteTarget(row);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAsset(deleteTarget.id);
      setDeleteTarget(null);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  const onTranscode = async (row) => {
    setError(null);
    setNotice(null);
    try {
      await startTranscode(row.id);
      setNotice(`Transcoding started for “${row.originalFilename}”.`);
      reload();
    } catch (e) {
      setError(e.message);
    }
  };

  // Pregunta a MediaConvert por un video en TRANSCODING y avisa del resultado.
  const onSync = async (row) => {
    setError(null);
    setNotice(null);
    setSyncingId(row.id);
    try {
      const updated = await syncTranscode(row.id);
      const name = row.caption || row.originalFilename;
      if (updated?.transcodeStatus === "READY") setNotice(`“${name}” is ready to play.`);
      else if (updated?.transcodeStatus === "FAILED") setError(`Transcoding failed for “${name}”. You can start it again.`);
      else setNotice(`“${name}” is still transcoding.`);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <DashSection id="media" title={t("sections.media")} icon="clapperboard">
      <Card><CardBody>
        <form onSubmit={submit} className="dash-form" noValidate>
          <DashField label="Entity type">
            <select
              className="dash-select"
              value={form.ownerType}
              onChange={(e) => setForm((f) => ({ ...f, ownerType: e.target.value, ownerId: "", ownerLabel: "" }))}
            >
              {SELECTABLE_OWNER_TYPES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </DashField>
          <DashField label="Entity">
            <EntityFilterPicker
              key={form.ownerType}
              ownerType={form.ownerType}
              onChange={({ id, label }) => setForm((f) => ({ ...f, ownerId: id, ownerLabel: label }))}
            />
          </DashField>
          <DashField label="File">
            <input
              className="dash-input"
              type="file"
              accept="image/*,video/mp4,video/webm"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </DashField>
          <DashField label="Caption (optional)">
            <input className="dash-input" value={form.caption} onChange={set("caption")} placeholder="e.g. Match highlights" />
          </DashField>
          <button type="submit" className="dash-btn dash-btn-g" disabled={uploading}>
            {uploading ? `Uploading… ${progress}%` : "Upload media"}
          </button>
        </form>

        {uploading && (
          <div style={{ marginTop: 10, height: 6, borderRadius: 4, background: "var(--card2)", overflow: "hidden" }}>
            <div style={{ width: `${progress}%`, height: "100%", background: "var(--green)", transition: "width .2s" }} />
          </div>
        )}

        <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", marginTop: 8 }}>
          Video: MP4, WebM · Image: JPG, PNG, WebP · max {MAX_VIDEOS} videos per entity · videos are
          transcoded to HLS and delivered via signed URLs · scanned &amp; moderated before publishing.
        </div>

        {notice && (
          <div role="status" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(42,157,79,.1)", border: "1px solid rgba(42,157,79,.3)", color: "var(--green)", fontSize: 12 }}>
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
            {error}
          </div>
        )}
      </CardBody></Card>

      <Card style={{ overflowX: "auto" }}>
        <div style={{ padding: "10px 12px 0", fontSize: 12, fontWeight: 700, color: "var(--text3)" }}>
          {form.ownerId.trim()
            ? `Media of ${form.ownerLabel || form.ownerType}`
            : `All uploaded media (${assets.length})`}
        </div>
        {loading
          ? <StatusMessage kind="loading" />
          : (
            <EntityTable
              rows={assets}
              onDelete={onDelete}
              deletePermission="content:moderate"
              empty={form.ownerId.trim() ? "No media for this entity yet." : "Nothing uploaded yet."}
              columns={[
                { key: "kind", label: "Type", align: "center", render: (r) => <span><IconText text={r.kind === "VIDEO" ? "🎥" : r.kind === "IMAGE" ? "🖼" : "📄"} size={13} /> {r.kind}</span> },
                { key: "owner", label: "Owner", render: (r) => <span className="dim" style={{ fontSize: 11 }}>{r.ownerType}<br />{r.ownerId}</span> },
                { key: "originalFilename", label: "File" },
                { key: "caption", label: "Caption", render: (r) => r.caption || <span className="dim">—</span> },
                { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status] ?? "gray"}>{r.status}</Badge> },
                {
                  key: "avStatus", label: "Antivirus", align: "center",
                  render: (r) => <Badge variant={AV_VARIANT[r.avStatus] ?? "gray"}>{AV_LABEL[r.avStatus] ?? r.avStatus}</Badge>,
                },
                {
                  key: "transcodeStatus", label: "Video", align: "center",
                  render: (r) => {
                    if (r.kind !== "VIDEO") return <span className="dim">—</span>;
                    const isClean = r.avStatus === "CLEAN";
                    // Sin escaneo limpio no hay transcode ni reproducción posibles.
                    if (!isClean) {
                      return <span className="dim" style={{ fontSize: 11 }}>{r.avStatus === "INFECTED" ? "blocked" : "awaiting scan"}</span>;
                    }
                    const canTranscode = ["NONE", "UPLOADED", "FAILED"].includes(r.transcodeStatus);
                    return (
                      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        <Badge variant={TRANSCODE_VARIANT[r.transcodeStatus] ?? "gray"}>{r.transcodeStatus}</Badge>
                        {r.transcodeStatus === "READY" && (
                          <button type="button" className="dash-btn dash-btn-g" onClick={() => setActiveVideo(r)}>▶ Play</button>
                        )}
                        {canTranscode && (
                          <button type="button" className="dash-btn" onClick={() => onTranscode(r)}>Transcode</button>
                        )}
                        {r.transcodeStatus === "TRANSCODING" && (
                          <button type="button" className="dash-btn dash-btn-o" onClick={() => onSync(r)} disabled={syncingId === r.id}>
                            {syncingId === r.id ? "Checking…" : "↻ Check status"}
                          </button>
                        )}
                      </span>
                    );
                  },
                },
              ]}
            />
          )}
      </Card>

      <VideoModal
        open={!!activeVideo}
        assetId={activeVideo?.id}
        title={activeVideo?.caption || activeVideo?.originalFilename}
        onClose={() => setActiveVideo(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        loading={deleting}
        title={t("media.deleteTitle", "Delete media")}
        message={t(
          "media.deleteConfirm",
          `This will permanently remove “${deleteTarget?.caption || deleteTarget?.originalFilename || "this file"}” from storage. This cannot be undone.`,
        )}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </DashSection>
  );
};

export default MediaManager;
