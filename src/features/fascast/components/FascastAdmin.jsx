import Icon from "../../../components/atoms/Icon";
import DateFieldInput from "../../../components/molecules/DateFieldInput";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashAction from "../../dashboard/components/DashAction";
import Badge from "../../../components/atoms/Badge";
import StatusMessage from "../../../components/molecules/StatusMessage";
import Pagination from "../../../components/molecules/Pagination";
import { Card, CardBody } from "../../../components/atoms/Card";
import { formatDayMonthYear } from "../../../lib/dateTime";
import {
  EPISODE_CATEGORIES,
  EPISODE_FORMATS,
  EPISODE_LANGUAGES,
  EPISODE_STATUSES,
  uploadFascastFile,
} from "../api/fascastApi";
import {
  useAdminEpisodes,
  useAdminPodcasts,
  useCreateEpisode,
  useCreatePodcast,
  useDeleteEpisode,
  useDeletePodcast,
  useUpdateEpisode,
} from "../hooks/useFascastApi";

const LIMIT = 15;
const label = (v) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");
const STATUS_BADGE = { PUBLISHED: "green", DRAFT: "gold", ARCHIVED: "dim" };
const RELATED_TYPES = ["COMPETITION", "TEAM", "MATCH", "COUNTRY", "PLAYER"];
const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const EMPTY = {
  podcastId: "",
  title: "",
  description: "",
  format: "NEWS_ROUNDUP",
  category: "GENERAL",
  language: "ES",
  status: "DRAFT",
  recordedOn: "",
  durationSeconds: "",
  relatedEntityType: "",
  relatedEntityId: "",
};

const Field = ({ label: text, children, error }) => (
  <label className="dash-field">
    <span>{text}</span>
    {children}
    {error && <small className="c-err">{error}</small>}
  </label>
);

/**
 * Panel de FASCAST (SUPER_ADMIN / MEDIA). Gestiona pódcasts y episodios:
 * los episodios se crean como DRAFT, admiten audio y/o vídeo y solo se pueden
 * publicar cuando tienen al menos un archivo.
 */
const FascastAdmin = () => {
  const { t } = useTranslation();
  const [mode, setMode] = useState("episodes"); // episodes | podcasts
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState({
    audioKey: null,
    audioContentType: null,
    videoKey: null,
    videoContentType: null,
  });
  const [ownerDraftId, setOwnerDraftId] = useState(() => uid());
  const [progress, setProgress] = useState({});
  const [error, setError] = useState(null);
  const [podcastForm, setPodcastForm] = useState({
    title: "",
    language: "ES",
    status: "PUBLISHED",
  });

  const podcasts = useAdminPodcasts();
  const episodes = useAdminEpisodes({ page, limit: LIMIT });
  const createEpisode = useCreateEpisode();
  const updateEpisode = useUpdateEpisode();
  const deleteEpisode = useDeleteEpisode();
  const createPodcast = useCreatePodcast();
  const deletePodcast = useDeletePodcast();

  const podcastOptions = useMemo(
    () =>
      (podcasts.data?.items ?? []).map((p) => ({
        value: p.id,
        label: p.title,
      })),
    [podcasts.data],
  );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFiles({
      audioKey: null,
      audioContentType: null,
      videoKey: null,
      videoContentType: null,
    });
    setOwnerDraftId(uid());
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (ep) => {
    setEditing(ep);
    setForm({
      podcastId: ep.podcastId,
      title: ep.title,
      description: ep.description ?? "",
      format: ep.format,
      category: ep.category,
      language: ep.language,
      status: ep.status,
      recordedOn: ep.publishedAt ? String(ep.publishedAt).slice(0, 10) : "",
      durationSeconds: ep.durationSeconds ?? "",
      relatedEntityType: ep.relatedEntityType ?? "",
      relatedEntityId: ep.relatedEntityId ?? "",
    });
    setFiles({
      audioKey: null,
      audioContentType: null,
      videoKey: null,
      videoContentType: null,
    });
    setError(null);
    setFormOpen(true);
  };

  const upload = async (kind, file, key) => {
    if (!file) return;
    setError(null);
    setProgress((p) => ({ ...p, [kind]: 0 }));
    try {
      const ownerId = editing?.id ?? ownerDraftId;
      const uploadedKey = await uploadFascastFile(
        { kind, ownerId, file },
        (pct) => setProgress((p) => ({ ...p, [kind]: pct })),
      );
      setFiles((f) => ({
        ...f,
        [key]: uploadedKey,
        [kind === "AUDIO" ? "audioContentType" : "videoContentType"]: file.type,
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setProgress((p) => ({ ...p, [kind]: null }));
    }
  };

  const submitEpisode = async (e) => {
    e.preventDefault();
    setError(null);
    const payload = {
      ...(editing ? {} : { podcastId: form.podcastId || undefined }),
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      format: form.format,
      category: form.category,
      language: form.language,
      status: form.status,
      recordedOn: form.recordedOn || undefined,
      durationSeconds: form.durationSeconds
        ? Number(form.durationSeconds)
        : undefined,
      relatedEntityType: form.relatedEntityType || undefined,
      relatedEntityId: form.relatedEntityId.trim() || undefined,
      ...(files.audioKey
        ? { audioKey: files.audioKey, audioContentType: files.audioContentType }
        : {}),
      ...(files.videoKey
        ? { videoKey: files.videoKey, videoContentType: files.videoContentType }
        : {}),
    };
    try {
      if (editing)
        await updateEpisode.mutateAsync({ id: editing.id, ...payload });
      else await createEpisode.mutateAsync(payload);
      setFormOpen(false);
      setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const submitPodcast = async (e) => {
    e.preventDefault();
    setError(null);
    if (!podcastForm.title.trim()) return;
    try {
      await createPodcast.mutateAsync({
        title: podcastForm.title.trim(),
        language: podcastForm.language,
        status: podcastForm.status,
      });
      setPodcastForm({ title: "", language: "ES", status: "PUBLISHED" });
    } catch (err) {
      setError(err.message);
    }
  };

  const busy =
    createEpisode.isPending ||
    updateEpisode.isPending ||
    deleteEpisode.isPending;

  return (
    <DashSection
      id="fascastAdmin"
      title={t("sections.fascastAdmin", "FASCAST")}
      icon="mic-2"
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="dash-btn dash-btn-o"
            onClick={() => setMode("podcasts")}
          >
            {t("fascast.admin.podcasts", "Podcasts")}
          </button>
          <button
            type="button"
            className="dash-btn dash-btn-o"
            onClick={() => setMode("episodes")}
          >
            {t("fascast.admin.episodes", "Episodes")}
          </button>
          {mode === "episodes" && !formOpen && (
            <DashAction
              permission={["platform:configure", "content:moderate"]}
              variant="g"
              onClick={openCreate}
            >
              {t("fascast.admin.create", "Create episode")}
            </DashAction>
          )}
        </div>
      }
    >
      {error && (
        <div
          role="alert"
          style={{
            marginBottom: 12,
            padding: "9px 12px",
            borderRadius: 6,
            background: "rgba(230,57,70,.1)",
            border: "1px solid rgba(230,57,70,.3)",
            color: "var(--red)",
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {mode === "podcasts" && (
        <Card>
          <CardBody>
            <form onSubmit={submitPodcast} className="dash-form">
              <Field label={t("fascast.admin.podcastTitle", "Podcast title")}>
                <input
                  className="dash-input"
                  value={podcastForm.title}
                  onChange={(e) =>
                    setPodcastForm((f) => ({ ...f, title: e.target.value }))
                  }
                  required
                />
              </Field>
              <Field label={t("fascast.admin.language", "Language")}>
                <select
                  className="dash-select"
                  value={podcastForm.language}
                  onChange={(e) =>
                    setPodcastForm((f) => ({ ...f, language: e.target.value }))
                  }
                >
                  {EPISODE_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {label(l)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("fascast.admin.status", "Status")}>
                <select
                  className="dash-select"
                  value={podcastForm.status}
                  onChange={(e) =>
                    setPodcastForm((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  {EPISODE_STATUSES.map((v) => (
                    <option key={v} value={v}>
                      {label(v)}
                    </option>
                  ))}
                </select>
              </Field>
              <div>
                <button
                  type="submit"
                  className="dash-btn dash-btn-g"
                  disabled={createPodcast.isPending}
                >
                  {t("fascast.admin.createPodcast", "Create podcast")}
                </button>
              </div>
            </form>
            {podcastOptions.length === 0 ? (
              <p className="dash-empty">
                {t("fascast.admin.noPodcasts", "No podcasts yet.")}
              </p>
            ) : (
              <table style={{ marginTop: 16 }}>
                <thead>
                  <tr>
                    <th>{t("fascast.admin.title", "Title")}</th>
                    <th>{t("fascast.admin.language", "Language")}</th>
                    <th>{t("fascast.admin.status", "Status")}</th>
                    <th className="r">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(podcasts.data?.items ?? []).map((p) => (
                    <tr key={p.id}>
                      <td>{p.title}</td>
                      <td>{p.language}</td>
                      <td>
                        <Badge variant={STATUS_BADGE[p.status] ?? "dim"}>
                          {label(p.status)}
                        </Badge>
                      </td>
                      <td className="r">
                        <DashAction
                          permission={["platform:configure", "content:moderate"]}
                          variant="r"
                          onClick={() =>
                            deletePodcast
                              .mutateAsync(p.id)
                              .catch((e) => setError(e.message))
                          }
                        >
                          {t("common.delete", "Delete")}
                        </DashAction>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}

      {mode === "episodes" && formOpen && (
        <Card>
          <CardBody>
            <form onSubmit={submitEpisode} className="dash-form">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
                  gap: 12,
                }}
              >
                <Field label={t("fascast.admin.podcast", "Podcast")}>
                  <select
                    className="dash-select"
                    required
                    value={form.podcastId}
                    onChange={set("podcastId")}
                  >
                    <option value="" disabled>
                      Select podcast
                    </option>
                    {podcastOptions.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("fascast.admin.title", "Title")}>
                  <input
                    className="dash-input"
                    required
                    value={form.title}
                    onChange={set("title")}
                    placeholder="Episode title"
                  />
                </Field>
                <Field label={t("fascast.format", "Format")}>
                  <select
                    className="dash-select"
                    value={form.format}
                    onChange={set("format")}
                  >
                    {EPISODE_FORMATS.map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("fascast.category", "Category")}>
                  <select
                    className="dash-select"
                    value={form.category}
                    onChange={set("category")}
                  >
                    {EPISODE_CATEGORIES.map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("fascast.admin.language", "Language")}>
                  <select
                    className="dash-select"
                    value={form.language}
                    onChange={set("language")}
                  >
                    {EPISODE_LANGUAGES.map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("fascast.admin.status", "Status")}>
                  <select
                    className="dash-select"
                    value={form.status}
                    onChange={set("status")}
                  >
                    {EPISODE_STATUSES.map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("fascast.admin.recordedOn", "Recorded on")}>
                  <DateFieldInput
                    value={form.recordedOn}
                    onChange={set("recordedOn")}
                  />
                </Field>
                <Field
                  label={t("fascast.admin.duration", "Duration (seconds)")}
                >
                  <input
                    className="dash-input"
                    type="number"
                    min="0"
                    value={form.durationSeconds}
                    onChange={set("durationSeconds")}
                  />
                </Field>
                <Field label={t("fascast.admin.relatedType", "Related to")}>
                  <select
                    className="dash-select"
                    value={form.relatedEntityType}
                    onChange={set("relatedEntityType")}
                  >
                    <option value="">Nothing (optional)</option>
                    {RELATED_TYPES.map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label={t("fascast.admin.relatedId", "Related entity ID")}
                >
                  <input
                    className="dash-input"
                    value={form.relatedEntityId}
                    onChange={set("relatedEntityId")}
                    placeholder="UUID (optional)"
                  />
                </Field>
              </div>
              <Field label={t("fascast.admin.description", "Description")}>
                <textarea
                  className="dash-input"
                  rows={4}
                  value={form.description}
                  onChange={set("description")}
                />
              </Field>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
                  gap: 12,
                }}
              >
                <div>
                  <label className="dash-field">
                    <span>
                      <Icon name="🔊" size={14} /> {t("fascast.admin.audio", "Audio (MP3/M4A)")}
                    </span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) =>
                        upload("AUDIO", e.target.files?.[0], "audioKey")
                      }
                    />
                    {progress.AUDIO != null && (
                      <progress max="100" value={progress.AUDIO} />
                    )}
                    {(files.audioKey || editing?.audioUrl) && (
                      <small className="mn">
                        <Icon name="check" size={13} />{" "}
                        {files.audioKey ??
                          t(
                            "fascast.admin.alreadyUploaded",
                            "Already uploaded",
                          )}
                      </small>
                    )}
                  </label>
                </div>
                <div>
                  <label className="dash-field">
                    <span><Icon name="🎬" size={14} /> {t("fascast.admin.video", "Video (MP4)")}</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) =>
                        upload("VIDEO", e.target.files?.[0], "videoKey")
                      }
                    />
                    {progress.VIDEO != null && (
                      <progress max="100" value={progress.VIDEO} />
                    )}
                    {(files.videoKey || editing?.videoUrl) && (
                      <small className="mn">
                        <Icon name="check" size={13} />{" "}
                        {files.videoKey ??
                          t(
                            "fascast.admin.alreadyUploaded",
                            "Already uploaded",
                          )}
                      </small>
                    )}
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="submit"
                  className="dash-btn dash-btn-g"
                  disabled={busy}
                >
                  {editing
                    ? t("common.save", "Save changes")
                    : t("fascast.admin.create", "Create episode")}
                </button>
                <button
                  type="button"
                  className="dash-btn dash-btn-o"
                  onClick={() => setFormOpen(false)}
                  disabled={busy}
                >
                  {t("common.cancel", "Cancel")}
                </button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {mode === "episodes" && !formOpen && (
        <>
        <Card style={{ overflowX: "auto" }}>
          {episodes.isLoading ? (
            <StatusMessage kind="loading" />
          ) : episodes.isError ? (
            <div className="dash-empty" style={{ color: "var(--red)" }}>
              {episodes.error?.message}
            </div>
          ) : (episodes.data?.items ?? []).length === 0 ? (
            <div className="dash-empty">
              {t("fascast.admin.empty", "No episodes yet — create one above.")}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t("fascast.admin.title", "Title")}</th>
                  <th>{t("fascast.format", "Format")}</th>
                  <th>{t("fascast.category", "Category")}</th>
                  <th>{t("fascast.admin.files", "Files")}</th>
                  <th>{t("fascast.admin.status", "Status")}</th>
                  <th>{t("fascast.admin.date", "Date")}</th>
                  <th className="r">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(episodes.data?.items ?? []).map((ep) => (
                  <tr key={ep.id}>
                    <td className="mn">{ep.number}</td>
                    <td>{ep.title}</td>
                    <td>
                      <Badge variant="blue">{label(ep.format)}</Badge>
                    </td>
                    <td>
                      <Badge variant="dim">{label(ep.category)}</Badge>
                    </td>
                    <td>
                      {ep.audioUrl ? <Icon name="🔊" size={14} /> : "—"}
                      {ep.videoUrl ? <Icon name="🎬" size={14} /> : ""}
                    </td>
                    <td>
                      <Badge variant={STATUS_BADGE[ep.status] ?? "dim"}>
                        {label(ep.status)}
                      </Badge>
                    </td>
                    <td className="mn">
                      {formatDayMonthYear(ep.publishedAt ?? ep.createdAt)}
                    </td>
                    <td className="r">
                      <span
                        style={{
                          display: "inline-flex",
                          gap: 6,
                          justifyContent: "flex-end",
                        }}
                      >
                        <DashAction
                          permission={["platform:configure", "content:moderate"]}
                          variant="o"
                          onClick={() => openEdit(ep)}
                        >
                          {t("common.edit", "Edit")}
                        </DashAction>
                        <DashAction
                          permission={["platform:configure", "content:moderate"]}
                          variant="r"
                          onClick={() => {
                            if (window.confirm(`Delete "${ep.title}"?`)) {
                              deleteEpisode
                                .mutateAsync(ep.id)
                                .catch((e) => setError(e.message));
                            }
                          }}
                        >
                          {t("common.delete", "Delete")}
                        </DashAction>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        {(episodes.data?.meta?.totalPages ?? 1) > 1 && (
          <div
            className="table-controls table-controls-bottom"
            style={{
              justifyContent: "flex-end",
              fontSize: 12,
            }}
          >
            <Pagination
              page={page}
              totalPages={episodes.data.meta.totalPages}
              onPageChange={setPage}
              previousLabel="Prev"
              nextLabel="Next"
            />
            <span className="mn">
              {page} / {episodes.data.meta.totalPages}
            </span>
          </div>
        )}
        </>
      )}
    </DashSection>
  );
};

export default FascastAdmin;
