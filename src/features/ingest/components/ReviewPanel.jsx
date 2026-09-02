import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useReviewDocument } from "../hooks/useIngest";
import EntitySearch from "./EntitySearch";
import {
  searchTeams,
  searchReferees,
  searchFederations,
  createTeam,
} from "../api/ingestApi";

/* ─── Modelo declarativo de referencias por tipo de documento ────────────── */
/*
 * Cada referencia mapea un campo de texto del OCR a un UUID que el backend
 * espera en resolvedReferences. `required` bloquea el approve hasta resolverla.
 * `kind: "team"` activa el sub-flujo de federación al crear.
 */
const DOCUMENT_REQUIREMENTS = {
  PLAYER_CV: {
    references: [
      { key: "currentClubId", label: "Current Club", kind: "team", source: "currentClub", required: true },
    ],
  },
  SQUAD_LIST: {
    references: [
      { key: "teamId", label: "Team", kind: "team", source: "teamName", required: true },
    ],
  },
  MATCH_SHEET: {
    references: [
      { key: "homeTeamId", label: "Home Team", kind: "team", source: "homeTeam", required: true },
      { key: "awayTeamId", label: "Away Team", kind: "team", source: "awayTeam", required: true },
      { key: "refereeId", label: "Referee", kind: "referee", source: "referee", required: false },
    ],
  },
};

const SEARCH_FN_BY_KIND = {
  team: searchTeams,
  referee: searchReferees,
};

/* ─── Normalización de extractedData ─────────────────────────────────────── */
/*
 * El OCR/LLM devuelve PLAYER_CV con los achievements como claves numéricas
 * top-level ("0","1"...) y el histórico de clubes como `transfers`. La UI
 * trabaja con arrays nombrados (`achievements`, `careerHistory`). Normalizamos
 * al cargar y revertimos al aprobar para no alterar la forma que espera el backend.
 */
function normalizeExtracted(raw, documentType) {
  if (documentType !== "PLAYER_CV") return { ...raw };

  const named = {};
  const numericAchievements = [];
  for (const [key, value] of Object.entries(raw)) {
    if (/^\d+$/.test(key)) {
      numericAchievements.push(value); // { club, year, title }
    } else {
      named[key] = value;
    }
  }

  return {
    ...named,
    careerHistory: raw.transfers ?? raw.careerHistory ?? [],
    internationalCaps: raw.internationalCaps ?? [],
    achievements: raw.achievements ?? numericAchievements,
  };
}

/** Revierte la normalización antes de enviar correctedData al backend. */
function denormalizeExtracted(data, documentType) {
  if (documentType !== "PLAYER_CV") return data;

  const { careerHistory, achievements, ...rest } = data;
  const out = { ...rest };

  /* careerHistory → transfers (nombre original del backend). */
  out.transfers = careerHistory ?? [];

  /* achievements → claves numéricas top-level "0","1"... */
  (achievements ?? []).forEach((ach, i) => {
    out[String(i)] = ach;
  });

  return out;
}

/* ─── Recolección de equipos para teamMap (PLAYER_CV) ────────────────────── */
/*
 * Los caps y achievements referencian equipos por UUID (FK). Recolectamos los
 * nombres únicos que aparecen y marcamos su obligatoriedad:
 *  - internationalCaps[].team (selección del jugador) → REQUERIDO (si no se
 *    resuelve, el backend descarta ese cap)
 *  - internationalCaps[].opponent (rival) → opcional
 *  - achievements[].club → opcional
 * Devuelve [{ name, required }] deduplicado (case-insensitive, se conserva la
 * primera grafía vista).
 */
function collectTeamNames(data) {
  const byKey = new Map(); // lowercased name → { name, required }

  const add = (raw, required) => {
    const name = String(raw ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    const prev = byKey.get(key);
    if (prev) {
      if (required && !prev.required) prev.required = true;
    } else {
      byKey.set(key, { name, required });
    }
  };

  (data.internationalCaps ?? []).forEach((cap) => {
    add(cap.team, true);      // selección → requerida
    add(cap.opponent, false); // rival → opcional
  });
  (data.achievements ?? []).forEach((ach) => add(ach.club, false));

  /* Requeridos primero, luego alfabético. */
  return [...byKey.values()].sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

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

/**
 * Imagen del documento con fallback. Las URLs de S3/CloudFront pueden requerir
 * firma; si fallan, mostramos un placeholder con enlace en vez de un ícono roto.
 */
const DocImage = ({ url, index }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className="rounded border w-full max-w-xs p-3 text-xs flex flex-col gap-1"
        style={{ borderColor: "var(--border)", background: "var(--card2)", color: "var(--text3)" }}
      >
        <span>Image {index + 1} unavailable (access denied)</span>
        <a href={url} target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--blue, #3b82f6)" }}>
          Open in new tab
        </a>
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={`Photo ${index + 1}`}
      className="rounded border w-full max-w-xs"
      style={{ borderColor: "var(--border)" }}
      onError={() => setFailed(true)}
    />
  );
};
DocImage.propTypes = { url: PropTypes.string.isRequired, index: PropTypes.number.isRequired };

/** Galería de imágenes del documento con fallback y estado vacío. */
const DocImageGallery = ({ imageUrls }) => {
  if (!imageUrls || imageUrls.length === 0) {
    return (
      <div className="p-4 rounded text-xs" style={{ background: "var(--card2)", color: "var(--text3)" }}>
        No photos available
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {imageUrls.map((url, i) => (
        <DocImage key={i} url={url} index={i} />
      ))}
    </div>
  );
};
DocImageGallery.propTypes = { imageUrls: PropTypes.array };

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
          <DocImageGallery imageUrls={imageUrls} />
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
          <DocImageGallery imageUrls={imageUrls} />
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

/* ─── Reference resolution ───────────────────────────────────────────────── */

/**
 * Sub-form de federación para crear un equipo. El backend exige federationId,
 * así que al crear un team el admin debe resolver primero su federación
 * (solo reuse — no se crean federaciones desde el review).
 */
const TeamCreateForm = ({ federation, onFederation }) => (
  <div className="mt-2 pl-2 border-l-2" style={{ borderColor: "var(--border)" }}>
    <p className="text-xs mb-1" style={{ color: "var(--text3)" }}>
      New teams require a federation. Search and select an existing one:
    </p>
    <EntitySearch
      label="Federation"
      initialName=""
      searchFn={searchFederations}
      getLabel={(f) => f.name}
      value={federation}
      onResolved={onFederation}
      required
      allowCreate={false}
    />
    {!federation && (
      <p className="text-xs mt-1" style={{ color: "var(--gold, #f59e0b)" }}>
        Select a federation to be able to create this team.
      </p>
    )}
  </div>
);
TeamCreateForm.propTypes = { federation: PropTypes.object, onFederation: PropTypes.func.isRequired };

/**
 * Renderiza el panel de resolución de referencias según DOCUMENT_REQUIREMENTS.
 * `resolved` es un mapa { [refKey]: resolution|null }. Al crear un team, la
 * resolución lleva además `fields.federation` con la federación elegida.
 */
const ReferenceResolver = ({ references, extracted, resolved, onResolve }) => {
  const setFederationFor = (refKey, federation) => {
    const current = resolved[refKey];
    if (!current) return;
    onResolve(refKey, { ...current, fields: { ...(current.fields ?? {}), federation } });
  };

  return (
    <div className="flex flex-col gap-4">
      {references.map((ref) => {
        const resolution = resolved[ref.key] ?? null;
        const isTeamCreate = ref.kind === "team" && resolution?.action === "create";

        return (
          <EntitySearch
            key={ref.key}
            label={ref.label}
            initialName={extracted?.[ref.source] ?? ""}
            searchFn={SEARCH_FN_BY_KIND[ref.kind]}
            value={resolution}
            required={ref.required}
            allowCreate={ref.kind === "team"}
            onResolved={(r) => onResolve(ref.key, r)}
            createForm={
              isTeamCreate ? (
                <TeamCreateForm
                  federation={resolution?.fields?.federation ?? null}
                  onFederation={(fed) => setFederationFor(ref.key, fed)}
                />
              ) : null
            }
          />
        );
      })}
    </div>
  );
};
ReferenceResolver.propTypes = {
  references: PropTypes.array.isRequired,
  extracted: PropTypes.object.isRequired,
  resolved: PropTypes.object.isRequired,
  onResolve: PropTypes.func.isRequired,
};

/**
 * Resuelve la lista consolidada de equipos que aparecen en caps/achievements.
 * Cada nombre único se resuelve una sola vez (reuse o create con federación).
 * `teamResolved` es un mapa { [lowerName]: resolution|null }.
 */
const TeamMapResolver = ({ teamNames, teamResolved, onResolve }) => {
  const setFederationFor = (key, federation) => {
    const current = teamResolved[key];
    if (!current) return;
    onResolve(key, { ...current, fields: { ...(current.fields ?? {}), federation } });
  };

  if (teamNames.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        These teams appear in caps &amp; achievements. National teams (marked required)
        must be resolved or their caps will be dropped. Rivals and achievement clubs are optional.
      </p>
      {teamNames.map(({ name, required }) => {
        const key = name.toLowerCase();
        const resolution = teamResolved[key] ?? null;
        const isCreate = resolution?.action === "create";
        return (
          <EntitySearch
            key={key}
            label={`${name}${required ? " (national team)" : ""}`}
            initialName={name}
            searchFn={searchTeams}
            value={resolution}
            required={required}
            allowCreate
            onResolved={(r) => onResolve(key, r)}
            createForm={
              isCreate ? (
                <TeamCreateForm
                  federation={resolution?.fields?.federation ?? null}
                  onFederation={(fed) => setFederationFor(key, fed)}
                />
              ) : null
            }
          />
        );
      })}
    </div>
  );
};
TeamMapResolver.propTypes = {
  teamNames: PropTypes.array.isRequired,
  teamResolved: PropTypes.object.isRequired,
  onResolve: PropTypes.func.isRequired,
};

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
    const raw = typeof document.extractedData === "string"
      ? JSON.parse(document.extractedData)
      : document.extractedData;
    return normalizeExtracted(raw, document.documentType);
  }, [document.extractedData, document.documentType]);

  const [formData, setFormData] = useState(extracted);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(extracted, null, 2));
  const [notes, setNotes] = useState("");
  const [resolved, setResolved] = useState({}); // { [refKey]: resolution|null }
  const [teamResolved, setTeamResolved] = useState({}); // { [lowerName]: resolution|null }
  const [resolveError, setResolveError] = useState(null);

  const imageUrls = extracted?.imageUrls ?? [];

  /* Referencias declaradas para este tipo de documento. */
  const references = DOCUMENT_REQUIREMENTS[document.documentType]?.references ?? [];

  /* Equipos únicos de caps/achievements (solo PLAYER_CV) para el teamMap. */
  const teamNames = useMemo(
    () => (document.documentType === "PLAYER_CV" ? collectTeamNames(formData) : []),
    [document.documentType, formData],
  );

  const handleResolve = (refKey, resolution) => {
    setResolved((prev) => ({ ...prev, [refKey]: resolution }));
  };

  const handleTeamResolve = (key, resolution) => {
    setTeamResolved((prev) => ({ ...prev, [key]: resolution }));
  };

  /** Un team del teamMap está listo si es reuse con id, o create con federación. */
  const isTeamReady = (key) => {
    const r = teamResolved[key];
    if (!r) return false;
    if (r.action === "reuse") return !!r.id;
    if (r.action === "create") return !!r.fields?.federation?.id;
    return false;
  };

  /* Selecciones nacionales (required) sin resolver → bloquean approve. */
  const missingTeams = teamNames.filter((tn) => tn.required && !isTeamReady(tn.name.toLowerCase()));

  /**
   * Una referencia está "lista" si:
   *  - es reuse con id, o
   *  - es create y (si es team) tiene federación elegida.
   */
  const isRefReady = (ref) => {
    const r = resolved[ref.key];
    if (!ref.required) return true; // opcionales nunca bloquean
    if (!r) return false;
    if (r.action === "reuse") return !!r.id;
    if (r.action === "create") {
      if (ref.kind === "team") return !!r.fields?.federation?.id;
      return true;
    }
    return false;
  };

  const missingRefs = references.filter((ref) => ref.required && !isRefReady(ref));
  const canApprove = missingRefs.length === 0 && missingTeams.length === 0;

  /**
   * Materializa las entidades marcadas como "create" y construye el mapa final
   * de resolvedReferences (refKey → UUID). Los reuse pasan directo.
   */
  /** Resuelve una entrada (reuse/create) a un UUID de team, o null. */
  const materializeTeam = async (r, name) => {
    if (!r) return null;
    if (r.action === "reuse" && r.id) return r.id;
    if (r.action === "create") {
      const federationId = r.fields?.federation?.id;
      if (!federationId) return null;
      const isNationalTeam = !!r.fields?.isNationalTeam;
      const created = await createTeam({ name: r.name ?? name, federationId, isNationalTeam });
      return created?.id ?? null;
    }
    return null;
  };

  const buildResolvedReferences = async () => {
    const out = {};

    /* Referencias singulares (currentClubId, etc.). */
    for (const ref of references) {
      const r = resolved[ref.key];
      if (!r) continue;
      if (ref.kind === "team") {
        const id = await materializeTeam(r, extracted?.[ref.source]);
        if (id) out[ref.key] = id;
      } else if (r.action === "reuse" && r.id) {
        out[ref.key] = r.id; // referee reuse-only
      }
    }

    /* teamMap: nombre (tal cual en el cap) → UUID. */
    if (teamNames.length > 0) {
      const teamMap = {};
      for (const { name } of teamNames) {
        const key = name.toLowerCase();
        const id = await materializeTeam(teamResolved[key], name);
        if (id) teamMap[name] = id;
      }
      if (Object.keys(teamMap).length > 0) {
        out.teamMap = JSON.stringify(teamMap);
      }
    }

    return out;
  };

  const handleApprove = async () => {
    setResolveError(null);
    if (!canApprove) return;
    try {
      const resolvedReferences = await buildResolvedReferences();
      await review.mutateAsync({
        documentId: document.id,
        decision: "APPROVED",
        notes,
        correctedData: denormalizeExtracted(formData, document.documentType),
        resolvedReferences,
      });
      onComplete?.();
    } catch (e) {
      setResolveError(e.message || "Failed to resolve references or approve.");
    }
  };

  const handleReject = async () => {
    setResolveError(null);
    try {
      await review.mutateAsync({ documentId: document.id, decision: "REJECTED", notes });
      onComplete?.();
    } catch (e) {
      setResolveError(e.message || "Failed to reject.");
    }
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

        {/* Reference resolution */}
        {references.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.references", "Resolve References")}
              </h4>
              {missingRefs.length > 0 ? (
                <Badge variant="gold">{missingRefs.length} required pending</Badge>
              ) : (
                <Badge variant="green">All required resolved</Badge>
              )}
            </div>
            <p className="text-xs mb-4" style={{ color: "var(--text3)" }}>
              {t("ingest.referencesHint", "Link each entity to an existing record, or create a new one. Required references must be resolved before approving.")}
            </p>
            <ReferenceResolver
              references={references}
              extracted={extracted}
              resolved={resolved}
              onResolve={handleResolve}
            />
          </div>
        )}

        {/* Team map — equipos en caps & achievements (PLAYER_CV) */}
        {teamNames.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.teamMap", "Teams in Caps & Achievements")}
              </h4>
              {missingTeams.length > 0 ? (
                <Badge variant="gold">{missingTeams.length} national team(s) pending</Badge>
              ) : (
                <Badge variant="green">All required resolved</Badge>
              )}
            </div>
            <TeamMapResolver
              teamNames={teamNames}
              teamResolved={teamResolved}
              onResolve={handleTeamResolve}
            />
          </div>
        )}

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

        {/* Blocking hint when required refs/teams are missing */}
        {!canApprove && (
          <div className="mt-4 p-2 rounded text-xs" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)", color: "var(--text2)" }}>
            Resolve before approving:{" "}
            {[
              ...missingRefs.map((r) => r.label),
              ...missingTeams.map((tn) => `${tn.name} (national team)`),
            ].join(", ")}.
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button
            type="button"
            className="dash-btn dash-btn-g"
            onClick={handleApprove}
            disabled={review.isPending || !canApprove}
            title={!canApprove ? "Resolve required references first" : undefined}
          >
            {review.isPending ? "…" : t("ingest.approve", "Approve")}
          </button>
          <button type="button" className="dash-btn" style={{ background: "var(--red)", color: "#fff" }} onClick={handleReject} disabled={review.isPending}>
            {review.isPending ? "…" : t("ingest.reject", "Reject")}
          </button>
        </div>

        {(review.error || resolveError) && (
          <div className="mt-3">
            <Badge variant="red">Error: {resolveError || review.error?.message}</Badge>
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
