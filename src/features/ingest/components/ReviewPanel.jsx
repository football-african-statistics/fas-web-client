import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useReviewDocument } from "../hooks/useIngest";

/* ─── Shared components ──────────────────────────────────────────────────── */

const DynamicForm = ({ fields, values, onChange }) => (
  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
    {fields.map((f) => (
      <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
        <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>{f.label}</label>
        <input
          type={f.type || "text"}
          className="dash-input w-full"
          value={values[f.key] ?? ""}
          onChange={(e) => onChange(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)}
        />
      </div>
    ))}
  </div>
);
DynamicForm.propTypes = { fields: PropTypes.array.isRequired, values: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

/** Tabla editable con botón "Add row". */
const EditableTable = ({ columns, rows, onChange, onAdd, onRemove }) => (
  <div>
    <div style={{ overflowX: "auto" }}>
      <table className="w-full text-xs">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="text-left pb-1 pr-2" style={{ color: "var(--text3)" }}>{col.label}</th>
            ))}
            <th className="pb-1" style={{ width: 30 }} />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr key={rowIdx} className="border-t" style={{ borderColor: "var(--border)" }}>
              {columns.map((col) => (
                <td key={col.key} className="py-1 pr-2">
                  <input
                    type={col.type || "text"}
                    className="dash-input w-full text-xs"
                    value={row[col.key] ?? ""}
                    onChange={(e) => onChange(rowIdx, col.key, col.type === "number" ? Number(e.target.value) : e.target.value)}
                  />
                </td>
              ))}
              <td className="py-1 text-center">
                <button type="button" className="text-xs" style={{ color: "var(--red)" }} onClick={() => onRemove(rowIdx)}>×</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <button type="button" className="dash-btn dash-btn-o text-xs mt-2" onClick={onAdd}>+ Add row</button>
  </div>
);
EditableTable.propTypes = { columns: PropTypes.array.isRequired, rows: PropTypes.array.isRequired, onChange: PropTypes.func.isRequired, onAdd: PropTypes.func.isRequired, onRemove: PropTypes.func.isRequired };

/** Tabs component. */
const Tabs = ({ tabs, active, onSelect }) => (
  <div className="flex gap-1 mb-4 border-b" style={{ borderColor: "var(--border)" }}>
    {tabs.map((tab) => (
      <button
        key={tab.key}
        type="button"
        className={`px-3 py-2 text-xs font-medium transition-colors ${active === tab.key ? "border-b-2" : ""}`}
        style={active === tab.key ? { borderColor: "var(--blue, #3b82f6)", color: "var(--text1)" } : { color: "var(--text3)" }}
        onClick={() => onSelect(tab.key)}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
Tabs.propTypes = { tabs: PropTypes.array.isRequired, active: PropTypes.string.isRequired, onSelect: PropTypes.func.isRequired };

const JsonEditor = ({ value, onChange }) => (
  <textarea className="dash-input w-full font-mono text-xs" rows={16} value={value} onChange={(e) => onChange(e.target.value)} />
);
JsonEditor.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

/* ─── PLAYER_CV Review ───────────────────────────────────────────────────── */

const PLAYER_PROFILE_FIELDS = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "dateOfBirth", label: "Date of Birth", type: "date" },
  { key: "nationality", label: "Nationality" },
  { key: "position", label: "Position" },
  { key: "heightCm", label: "Height (cm)", type: "number" },
  { key: "weightKg", label: "Weight (kg)", type: "number" },
  { key: "preferredFoot", label: "Preferred Foot" },
  { key: "currentClub", label: "Current Club" },
  { key: "placeOfBirth", label: "Place of Birth" },
  { key: "languages", label: "Languages", wide: true },
  { key: "email", label: "Email", type: "email" },
];

const CAREER_COLUMNS = [
  { key: "clubName", label: "Club" },
  { key: "startYear", label: "From", type: "number" },
  { key: "endYear", label: "To", type: "number" },
  { key: "division", label: "Division" },
  { key: "country", label: "Country" },
];

const CAPS_COLUMNS = [
  { key: "date", label: "Date" },
  { key: "team", label: "Team" },
  { key: "competition", label: "Competition" },
  { key: "opponent", label: "Opponent" },
];

const ACHIEVEMENTS_COLUMNS = [
  { key: "title", label: "Title" },
  { key: "year", label: "Year", type: "number" },
  { key: "club", label: "Club" },
];

const PlayerCvReview = ({ data, onChange, imageUrls }) => {
  const [tab, setTab] = useState("profile");

  const updateField = (key, value) => onChange({ ...data, [key]: value });
  const updateCareer = (idx, key, val) => {
    const arr = [...(data.careerHistory ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, careerHistory: arr });
  };
  const addCareer = () => onChange({ ...data, careerHistory: [...(data.careerHistory ?? []), {}] });
  const removeCareer = (idx) => onChange({ ...data, careerHistory: (data.careerHistory ?? []).filter((_, i) => i !== idx) });

  const updateCaps = (idx, key, val) => {
    const arr = [...(data.internationalCaps ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, internationalCaps: arr });
  };
  const addCap = () => onChange({ ...data, internationalCaps: [...(data.internationalCaps ?? []), {}] });
  const removeCap = (idx) => onChange({ ...data, internationalCaps: (data.internationalCaps ?? []).filter((_, i) => i !== idx) });

  const updateAch = (idx, key, val) => {
    const arr = [...(data.achievements ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, achievements: arr });
  };
  const addAch = () => onChange({ ...data, achievements: [...(data.achievements ?? []), {}] });
  const removeAch = (idx) => onChange({ ...data, achievements: (data.achievements ?? []).filter((_, i) => i !== idx) });

  return (
    <div>
      <Tabs
        tabs={[
          { key: "profile", label: "Profile" },
          { key: "career", label: "Career History" },
          { key: "international", label: "International & Achievements" },
        ]}
        active={tab}
        onSelect={setTab}
      />

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Images */}
          <div>
            {imageUrls.length > 0 ? (
              <div className="flex flex-col gap-2">
                {imageUrls.map((url, i) => (
                  <img key={i} src={url} alt={`Photo ${i + 1}`} className="rounded border w-full max-w-xs" style={{ borderColor: "var(--border)" }} />
                ))}
              </div>
            ) : (
              <div className="p-4 rounded text-xs" style={{ background: "var(--card2)", color: "var(--text3)" }}>No photos available</div>
            )}
          </div>
          {/* Form */}
          <DynamicForm fields={PLAYER_PROFILE_FIELDS} values={data} onChange={updateField} />
        </div>
      )}

      {tab === "career" && (
        <EditableTable
          columns={CAREER_COLUMNS}
          rows={data.careerHistory ?? []}
          onChange={updateCareer}
          onAdd={addCareer}
          onRemove={removeCareer}
        />
      )}

      {tab === "international" && (
        <div className="flex flex-col gap-6">
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>International Caps</h4>
            <EditableTable columns={CAPS_COLUMNS} rows={data.internationalCaps ?? []} onChange={updateCaps} onAdd={addCap} onRemove={removeCap} />
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Achievements</h4>
            <EditableTable columns={ACHIEVEMENTS_COLUMNS} rows={data.achievements ?? []} onChange={updateAch} onAdd={addAch} onRemove={removeAch} />
          </div>
        </div>
      )}
    </div>
  );
};
PlayerCvReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired, imageUrls: PropTypes.array.isRequired };

/* ─── MATCH_SHEET Review ─────────────────────────────────────────────────── */

const MATCH_META_FIELDS = [
  { key: "homeTeam", label: "Home Team" },
  { key: "awayTeam", label: "Away Team" },
  { key: "matchDate", label: "Match Date", type: "date" },
  { key: "venue", label: "Venue" },
  { key: "referee", label: "Referee" },
  { key: "homeScore", label: "Home Score", type: "number" },
  { key: "awayScore", label: "Away Score", type: "number" },
];

const LINEUP_COLUMNS = [
  { key: "shirtNumber", label: "#", type: "number" },
  { key: "name", label: "Player Name" },
];

const EVENT_COLUMNS = [
  { key: "minute", label: "Min", type: "number" },
  { key: "type", label: "Type" },
  { key: "player", label: "Player" },
  { key: "team", label: "Team" },
];

const MatchSheetReview = ({ data, onChange }) => {
  const [tab, setTab] = useState("meta");

  const updateField = (key, value) => onChange({ ...data, [key]: value });

  const makeTableHandlers = (arrayKey) => ({
    rows: data[arrayKey] ?? [],
    onChange: (idx, key, val) => {
      const arr = [...(data[arrayKey] ?? [])];
      arr[idx] = { ...arr[idx], [key]: val };
      onChange({ ...data, [arrayKey]: arr });
    },
    onAdd: () => onChange({ ...data, [arrayKey]: [...(data[arrayKey] ?? []), {}] }),
    onRemove: (idx) => onChange({ ...data, [arrayKey]: (data[arrayKey] ?? []).filter((_, i) => i !== idx) }),
  });

  return (
    <div>
      <Tabs
        tabs={[
          { key: "meta", label: "Match Info" },
          { key: "lineups", label: "Lineups" },
          { key: "events", label: "Events" },
        ]}
        active={tab}
        onSelect={setTab}
      />

      {tab === "meta" && (
        <DynamicForm fields={MATCH_META_FIELDS} values={data} onChange={updateField} />
      )}

      {tab === "lineups" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>{data.homeTeam || "Home"} Lineup</h4>
            <EditableTable columns={LINEUP_COLUMNS} {...makeTableHandlers("homeLineup")} />
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>{data.awayTeam || "Away"} Lineup</h4>
            <EditableTable columns={LINEUP_COLUMNS} {...makeTableHandlers("awayLineup")} />
          </div>
        </div>
      )}

      {tab === "events" && (
        <EditableTable columns={EVENT_COLUMNS} {...makeTableHandlers("events")} />
      )}
    </div>
  );
};
MatchSheetReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

/* ─── COACH_PROFILE Review ───────────────────────────────────────────────── */

const COACH_PROFILE_FIELDS = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "dateOfBirth", label: "Date of Birth", type: "date" },
  { key: "nationality", label: "Nationality" },
  { key: "licenseType", label: "License Type" },
  { key: "tacticalStyle", label: "Tactical Style" },
  { key: "currentClub", label: "Current Club" },
  { key: "email", label: "Email", type: "email" },
];

const COACH_HISTORY_COLUMNS = [
  { key: "clubName", label: "Club" },
  { key: "role", label: "Role" },
  { key: "startYear", label: "From", type: "number" },
  { key: "endYear", label: "To", type: "number" },
  { key: "country", label: "Country" },
];

const CoachProfileReview = ({ data, onChange, imageUrls }) => {
  const [tab, setTab] = useState("profile");

  const updateField = (key, value) => onChange({ ...data, [key]: value });
  const updateHistory = (idx, key, val) => {
    const arr = [...(data.coachHistory ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, coachHistory: arr });
  };
  const addHistory = () => onChange({ ...data, coachHistory: [...(data.coachHistory ?? []), {}] });
  const removeHistory = (idx) => onChange({ ...data, coachHistory: (data.coachHistory ?? []).filter((_, i) => i !== idx) });

  return (
    <div>
      <Tabs
        tabs={[
          { key: "profile", label: "Profile" },
          { key: "history", label: "Coaching History" },
        ]}
        active={tab}
        onSelect={setTab}
      />

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            {imageUrls.length > 0 ? (
              <div className="flex flex-col gap-2">
                {imageUrls.map((url, i) => (
                  <img key={i} src={url} alt={`Photo ${i + 1}`} className="rounded border w-full max-w-xs" style={{ borderColor: "var(--border)" }} />
                ))}
              </div>
            ) : (
              <div className="p-4 rounded text-xs" style={{ background: "var(--card2)", color: "var(--text3)" }}>No photos available</div>
            )}
          </div>
          <DynamicForm fields={COACH_PROFILE_FIELDS} values={data} onChange={updateField} />
        </div>
      )}

      {tab === "history" && (
        <EditableTable columns={COACH_HISTORY_COLUMNS} rows={data.coachHistory ?? []} onChange={updateHistory} onAdd={addHistory} onRemove={removeHistory} />
      )}
    </div>
  );
};
CoachProfileReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired, imageUrls: PropTypes.array.isRequired };

/* ─── REFEREE_PROFILE Review ─────────────────────────────────────────────── */

const REFEREE_FIELDS = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "badgeType", label: "Badge Type" },
  { key: "division", label: "Division" },
  { key: "federation", label: "Federation" },
  { key: "city", label: "City" },
];

/* ─── ReviewPanel ────────────────────────────────────────────────────────── */

/**
 * Panel de revisión para documentos con status REVIEW.
 * Renderiza UI específica por documentType con tabs y tablas editables.
 */
const ReviewPanel = ({ document, onComplete }) => {
  const { t } = useTranslation();
  const review = useReviewDocument();

  const extracted = useMemo(() => {
    if (!document.extractedData) return {};
    return typeof document.extractedData === "string"
      ? JSON.parse(document.extractedData)
      : document.extractedData;
  }, [document.extractedData]);

  const [formData, setFormData] = useState(extracted);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(extracted, null, 2));
  const [notes, setNotes] = useState("");

  const imageUrls = extracted?.imageUrls ?? [];

  const handleApprove = async () => {
    await review.mutateAsync({ documentId: document.id, decision: "APPROVED", notes });
    onComplete?.();
  };

  const handleReject = async () => {
    await review.mutateAsync({ documentId: document.id, decision: "REJECTED", notes });
    onComplete?.();
  };

  /* Render the type-specific review UI. */
  const renderTypeReview = () => {
    switch (document.documentType) {
      case "PLAYER_CV":
        return <PlayerCvReview data={formData} onChange={setFormData} imageUrls={imageUrls} />;
      case "MATCH_SHEET":
        return <MatchSheetReview data={formData} onChange={setFormData} />;
      case "COACH_PROFILE":
        return <CoachProfileReview data={formData} onChange={setFormData} imageUrls={imageUrls} />;
      case "REFEREE_PROFILE":
        return (
          <DynamicForm fields={REFEREE_FIELDS} values={formData} onChange={(key, val) => setFormData((prev) => ({ ...prev, [key]: val }))} />
        );
      default:
        return (
          <div>
            <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
              {t("ingest.jsonData", "Extracted Data (JSON)")}
            </label>
            <JsonEditor value={jsonText} onChange={setJsonText} />
          </div>
        );
    }
  };

  return (
    <Card>
      <CardHead
        title={t("ingest.review", "Review Document")}
        right={<Badge variant="gold">{document.documentType}</Badge>}
      />
      <CardBody>
        {/* Type-specific review */}
        {renderTypeReview()}

        {/* OCR raw text (collapsible, for reference) */}
        {document.ocrRawText && (
          <details className="mt-4">
            <summary className="text-xs cursor-pointer" style={{ color: "var(--text3)" }}>Show OCR Raw Text</summary>
            <pre className="mt-2 p-3 rounded text-xs whitespace-pre-wrap" style={{ background: "var(--card2)", color: "var(--text2)" }}>
              {document.ocrRawText}
            </pre>
          </details>
        )}

        {/* Notes */}
        <div className="mt-4">
          <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
            {t("ingest.notes", "Notes (optional)")}
          </label>
          <textarea
            className="dash-input w-full"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("ingest.notesPlaceholder", "Add notes for rejection reason or corrections...")}
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button type="button" className="dash-btn dash-btn-g" onClick={handleApprove} disabled={review.isPending}>
            {review.isPending ? "…" : t("ingest.approve", "Approve")}
          </button>
          <button type="button" className="dash-btn" style={{ background: "var(--red)", color: "#fff" }} onClick={handleReject} disabled={review.isPending}>
            {review.isPending ? "…" : t("ingest.reject", "Reject")}
          </button>
        </div>

        {review.error && (
          <div className="mt-3">
            <Badge variant="red">Error: {review.error.message}</Badge>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

ReviewPanel.propTypes = {
  document: PropTypes.shape({
    id: PropTypes.string.isRequired,
    documentType: PropTypes.string.isRequired,
    extractedData: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    ocrRawText: PropTypes.string,
  }).isRequired,
  onComplete: PropTypes.func,
};

export default ReviewPanel;
