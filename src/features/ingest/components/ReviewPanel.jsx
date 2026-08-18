import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useReviewDocument } from "../hooks/useIngest";

/* ─── Esquemas de campos por tipo de documento ────────────────────────────── */

const FIELD_SCHEMAS = {
  PLAYER_CV: [
    { key: "firstName", label: "First Name", type: "text" },
    { key: "lastName", label: "Last Name", type: "text" },
    { key: "dateOfBirth", label: "Date of Birth", type: "date" },
    { key: "nationality", label: "Nationality", type: "text" },
    { key: "position", label: "Position", type: "text" },
    { key: "shirtNumber", label: "Shirt Number", type: "number" },
    { key: "heightCm", label: "Height (cm)", type: "number" },
    { key: "weightKg", label: "Weight (kg)", type: "number" },
    { key: "preferredFoot", label: "Preferred Foot", type: "text" },
    { key: "currentClub", label: "Current Club", type: "text" },
    { key: "placeOfBirth", label: "Place of Birth", type: "text" },
  ],
  MATCH_SHEET: [
    { key: "homeTeam", label: "Home Team", type: "text" },
    { key: "awayTeam", label: "Away Team", type: "text" },
    { key: "matchDate", label: "Match Date", type: "date" },
    { key: "venue", label: "Venue", type: "text" },
    { key: "homeScore", label: "Home Score", type: "number" },
    { key: "awayScore", label: "Away Score", type: "number" },
    { key: "referee", label: "Referee", type: "text" },
  ],
};

/* ─── Componente formulario dinámico ─────────────────────────────────────── */

const DynamicForm = ({ fields, values, onChange }) => (
  <div className="grid gap-3">
    {fields.map((f) => (
      <div key={f.key}>
        <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>{f.label}</label>
        <input
          type={f.type}
          className="dash-input w-full"
          value={values[f.key] ?? ""}
          onChange={(e) => onChange(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)}
        />
      </div>
    ))}
  </div>
);
DynamicForm.propTypes = {
  fields: PropTypes.array.isRequired,
  values: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
};

const JsonEditor = ({ value, onChange }) => (
  <textarea
    className="dash-input w-full font-mono text-xs"
    rows={16}
    value={value}
    onChange={(e) => onChange(e.target.value)}
  />
);
JsonEditor.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

/* ─── ReviewPanel ────────────────────────────────────────────────────────── */

/**
 * Panel de revisión para documentos con status READY_FOR_REVIEW.
 * Layout 2 columnas: izquierda imágenes, derecha form editable.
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

  const [formValues, setFormValues] = useState(extracted);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(extracted, null, 2));
  const [notes, setNotes] = useState("");

  const schema = FIELD_SCHEMAS[document.documentType];
  const hasSchema = !!schema;

  const handleFieldChange = (key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleApprove = async () => {
    await review.mutateAsync({
      documentId: document.id,
      decision: "APPROVED",
      notes,
    });
    onComplete?.();
  };

  const handleReject = async () => {
    await review.mutateAsync({
      documentId: document.id,
      decision: "REJECTED",
      notes,
    });
    onComplete?.();
  };

  const imageUrls = extracted?.imageUrls ?? [];

  return (
    <Card>
      <CardHead
        title={t("ingest.review", "Review Document")}
        right={<Badge variant="gold">{document.documentType}</Badge>}
      />
      <CardBody>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Columna izquierda — imágenes / OCR raw */}
          <div>
            {imageUrls.length > 0 ? (
              <div className="flex flex-col gap-3">
                {imageUrls.map((url, i) => (
                  <img key={i} src={url} alt={`Page ${i + 1}`} className="rounded border w-full" style={{ borderColor: "var(--border)" }} />
                ))}
              </div>
            ) : (
              <div className="p-4 rounded" style={{ background: "var(--card2)" }}>
                <p className="text-xs font-semibold mb-2" style={{ color: "var(--text2)" }}>OCR Raw Text</p>
                <pre className="text-xs whitespace-pre-wrap" style={{ color: "var(--text2)" }}>
                  {document.ocrRawText || t("ingest.noPreview", "No preview available")}
                </pre>
              </div>
            )}
          </div>

          {/* Columna derecha — form editable */}
          <div>
            {hasSchema ? (
              <DynamicForm fields={schema} values={formValues} onChange={handleFieldChange} />
            ) : (
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
                  {t("ingest.jsonData", "Extracted Data (JSON)")}
                </label>
                <JsonEditor value={jsonText} onChange={setJsonText} />
              </div>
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
              <button
                type="button"
                className="dash-btn dash-btn-g"
                onClick={handleApprove}
                disabled={review.isPending}
              >
                {review.isPending ? "…" : t("ingest.approve", "Approve")}
              </button>
              <button
                type="button"
                className="dash-btn"
                style={{ background: "var(--red)", color: "#fff" }}
                onClick={handleReject}
                disabled={review.isPending}
              >
                {review.isPending ? "…" : t("ingest.reject", "Reject")}
              </button>
            </div>

            {review.error && (
              <div className="mt-3">
                <Badge variant="red">Error: {review.error.message}</Badge>
              </div>
            )}
          </div>
        </div>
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
