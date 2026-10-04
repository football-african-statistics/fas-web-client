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
  searchStadiums,
  searchPlayers,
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
  MATCH_SHEET: {
    references: [
      { key: "homeTeamId", label: "Home Team", kind: "team", source: "homeTeam", required: true },
      { key: "awayTeamId", label: "Away Team", kind: "team", source: "awayTeam", required: true },
      { key: "refereeId", label: "Referee", kind: "referee", source: "referee", required: false },
      { key: "stadiumId", label: "Stadium", kind: "stadium", source: "venue", required: false },
    ],
  },
};

/**
 * Devuelve la lista de referencias a resolver para un documento.
 * Estático para PLAYER_CV/MATCH_SHEET; dinámico para SQUAD_LIST porque su
 * extractedData puede venir con uno o dos equipos:
 *  - un equipo:  { teamName, players }        → teamId
 *  - dos equipos:{ homeTeam:{teamName}, awayTeam:{teamName} } → homeTeamId + awayTeamId
 */
function resolveReferences(documentType, data) {
  if (documentType === "SQUAD_LIST") {
    if (data?.homeTeam || data?.awayTeam) {
      return [
        { key: "homeTeamId", label: "Home Team", kind: "team", initialName: data?.homeTeam?.teamName ?? "", required: true },
        { key: "awayTeamId", label: "Away Team", kind: "team", initialName: data?.awayTeam?.teamName ?? "", required: true },
      ];
    }
    return [
      { key: "teamId", label: "Team", kind: "team", initialName: data?.teamName ?? "", required: true },
    ];
  }
  const refs = DOCUMENT_REQUIREMENTS[documentType]?.references ?? [];
  /* Resolver initialName desde `source` para los tipos estáticos. */
  return refs.map((r) => ({ ...r, initialName: r.initialName ?? data?.[r.source] ?? "" }));
}

const SEARCH_FN_BY_KIND = {
  team: searchTeams,
  referee: searchReferees,
  stadium: searchStadiums,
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

/**
 * Prepara el correctedData antes de enviarlo al backend.
 * El backend espera `achievements` como ARRAY (no claves numéricas), `transfers`
 * como array, e IGNORA las imageUrls (presigned efímeras — no persistir).
 */
function denormalizeExtracted(data, documentType) {
  if (documentType !== "PLAYER_CV") return stripEphemeralImages(data);

  const { careerHistory, achievements, ...rest } = data;

  /* Descartar imageUrls (efímeras) y cualquier clave numérica residual. */
  const cleaned = {};
  for (const [key, value] of Object.entries(rest)) {
    if (key === "imageUrls") continue;
    if (/^\d+$/.test(key)) continue;
    cleaned[key] = value;
  }

  return {
    ...cleaned,
    transfers: careerHistory ?? [],
    internationalCaps: data.internationalCaps ?? [],
    achievements: achievements ?? [], // array, no claves numéricas
  };
}

/** Quita imageUrls efímeras de cualquier correctedData (tipos no PLAYER_CV). */
function stripEphemeralImages(data) {
  if (!data || typeof data !== "object") return data;
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "imageUrls") continue;
    out[key] = value;
  }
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

/* ─── Recolección de jugadores para playerMap (MATCH_SHEET) ──────────────── */
/*
 * Los eventos y alineaciones referencian jugadores por nombre. El playerMap
 * (nombre→UUID) es opcional: sin él, los eventos se omiten pero las alineaciones
 * se guardan igual con el nombre. Recolectamos los nombres únicos de:
 *  - homeLineup[].name, awayLineup[].name
 *  - goals/yellowCards/redCards[].playerName
 *  - substitutions[].playerIn, .playerOut
 * Devuelve [{ name }] deduplicado (case-insensitive).
 */
function collectPlayerNames(data) {
  const byKey = new Map();
  const add = (raw) => {
    const name = String(raw ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, { name });
  };

  (data.homeLineup ?? []).forEach((p) => add(p.name));
  (data.awayLineup ?? []).forEach((p) => add(p.name));
  (data.goals ?? []).forEach((e) => add(e.playerName));
  (data.yellowCards ?? []).forEach((e) => add(e.playerName));
  (data.redCards ?? []).forEach((e) => add(e.playerName));
  (data.substitutions ?? []).forEach((e) => { add(e.playerIn); add(e.playerOut); });

  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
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
                <td key={col.key} className="py-1 pr-2 text-center">
                  {col.type === "select" ? (
                    <select
                      className="dash-input w-full text-xs"
                      value={row[col.key] ?? ""}
                      onChange={(e) => onChange(rowIdx, col.key, e.target.value || null)}
                    >
                      {(col.options ?? []).map((opt) => (
                        <option key={opt.value ?? "__empty"} value={opt.value ?? ""}>{opt.label}</option>
                      ))}
                    </select>
                  ) : col.type === "checkbox" ? (
                    <input
                      type="checkbox"
                      checked={!!row[col.key]}
                      onChange={(e) => onChange(rowIdx, col.key, e.target.checked)}
                    />
                  ) : (
                    <input
                      type={col.type || "text"}
                      className="dash-input w-full text-xs"
                      value={row[col.key] ?? ""}
                      onChange={(e) => onChange(rowIdx, col.key, col.type === "number" ? Number(e.target.value) : e.target.value)}
                    />
                  )}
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
const DocImage = ({ url, index, selectable, selected, onSelect }) => {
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
    <div className="max-w-xs">
      <img
        src={url}
        alt={`Photo ${index + 1}`}
        className="rounded border w-full"
        style={{ borderColor: selected ? "var(--green)" : "var(--border)", borderWidth: selected ? 2 : 1 }}
        onError={() => setFailed(true)}
      />
      {selectable && (
        <button
          type="button"
          className={`dash-btn text-xs mt-1 w-full ${selected ? "dash-btn-g" : "dash-btn-o"}`}
          onClick={onSelect}
        >
          {selected ? "✓ Profile photo" : "Use as profile photo"}
        </button>
      )}
    </div>
  );
};
DocImage.propTypes = {
  url: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  selectable: PropTypes.bool,
  selected: PropTypes.bool,
  onSelect: PropTypes.func,
};

/**
 * Galería de imágenes del documento. Si se pasan `imageKeys` + `onSelectProfile`,
 * cada imagen puede elegirse como foto de perfil (profileImageKey).
 */
const DocImageGallery = ({ imageUrls, imageKeys, profileImageKey, onSelectProfile }) => {
  if (!imageUrls || imageUrls.length === 0) {
    return (
      <div className="p-4 rounded text-xs" style={{ background: "var(--card2)", color: "var(--text3)" }}>
        No photos available
      </div>
    );
  }
  const selectable = typeof onSelectProfile === "function" && Array.isArray(imageKeys);
  return (
    <div className="flex flex-col gap-3">
      {imageUrls.map((url, i) => {
        const key = imageKeys?.[i];
        return (
          <DocImage
            key={key ?? i}
            url={url}
            index={i}
            selectable={selectable && !!key}
            selected={selectable && key === profileImageKey}
            onSelect={() => onSelectProfile(key)}
          />
        );
      })}
    </div>
  );
};
DocImageGallery.propTypes = {
  imageUrls: PropTypes.array,
  imageKeys: PropTypes.array,
  profileImageKey: PropTypes.string,
  onSelectProfile: PropTypes.func,
};

/* ─── PLAYER_CV Review ───────────────────────────────────────────────────── */

const PLAYER_PROFILE_FIELDS = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "dateOfBirth", label: "Date of Birth", type: "date" },
  { key: "nationality", label: "Nationality" },
  { key: "position", label: "Position" },
  { key: "shirtNumber", label: "Shirt Number", type: "number" },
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

/* ─── Player attributes ──────────────────────────────────────────────────── */

const ATTRIBUTE_CATEGORIES = [
  { key: "TECHNICAL", label: "Technical", scored: true },
  { key: "FITNESS", label: "Fitness", scored: false },
  { key: "PSYCHE", label: "Psyche", scored: false },
  { key: "QUALITY", label: "Quality", scored: false },
];

/** Deriva un code UPPER_SNAKE_CASE desde el displayName. */
const toCode = (name) => String(name ?? "").trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");

/** Convierte un code UPPER_SNAKE_CASE en un label legible ("FREE_KICKS" → "Free Kicks"). */
const prettifyCode = (code) => {
  if (!code) return "";
  return String(code)
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

/**
 * Editor de atributos del jugador, agrupados por categoría.
 * - TECHNICAL: displayName + input numérico (scoreValue 0–100).
 * - FITNESS/PSYCHE/QUALITY: chips de presencia (sin puntaje).
 * `attributes` es un array [{ code, displayName, category, scoreValue }].
 */
const AttributesEditor = ({ attributes, onChange }) => {
  /* Normaliza el label: el backend puede usar displayName, name o solo code. */
  const labelOf = (a) => a.displayName ?? a.name ?? prettifyCode(a.code) ?? "";

  const list = (attributes ?? []).map((a) => ({ ...a, displayName: labelOf(a) }));

  const updateItem = (idx, patch) => {
    const arr = [...list];
    arr[idx] = { ...arr[idx], ...patch };
    onChange(arr);
  };
  const removeItem = (idx) => onChange(list.filter((_, i) => i !== idx));
  const addItem = (category) => {
    const scored = category === "TECHNICAL";
    onChange([...list, { code: "", displayName: "", category, scoreValue: scored ? 0 : null }]);
  };

  const byCategory = (cat) =>
    list.map((a, i) => ({ a, i })).filter(({ a }) => a.category === cat);

  return (
    <div className="flex flex-col gap-6">
      {ATTRIBUTE_CATEGORIES.map(({ key, label, scored }) => {
        const items = byCategory(key);
        return (
          <div key={key}>
            <div className="flex items-center gap-2 mb-2">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>{label}</h4>
              <button type="button" className="dash-btn dash-btn-o text-xs" onClick={() => addItem(key)}>+ Add</button>
            </div>

            {items.length === 0 && (
              <p className="text-xs" style={{ color: "var(--text3)" }}>None.</p>
            )}

            {scored ? (
              <div className="flex flex-col gap-2">
                {items.map(({ a, i }) => (
                  <div key={a.code || i} className="flex items-center gap-2">
                    <input
                      type="text"
                      className="dash-input flex-1 text-xs"
                      style={{ textAlign: "left" }}
                      placeholder="Attribute name"
                      value={a.displayName ?? ""}
                      onChange={(e) => updateItem(i, { displayName: e.target.value, code: a.code || toCode(e.target.value) })}
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="dash-input text-xs"
                      style={{ width: "5rem" }}
                      placeholder="0-100"
                      value={a.scoreValue ?? ""}
                      onChange={(e) => updateItem(i, { scoreValue: e.target.value === "" ? null : Number(e.target.value) })}
                    />
                    <button type="button" className="text-xs" style={{ color: "var(--red)" }} onClick={() => removeItem(i)}>×</button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {items.map(({ a, i }) => (
                  <div
                    key={i}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs"
                    style={{ background: "var(--card2)", border: "1px solid var(--border)" }}
                  >
                    <input
                      className="bg-transparent outline-none text-xs"
                      style={{ color: "var(--text1)", width: `${Math.max(6, (a.displayName?.length ?? 8))}ch` }}
                      placeholder="name"
                      value={a.displayName ?? ""}
                      onChange={(e) => updateItem(i, { displayName: e.target.value, code: a.code || toCode(e.target.value) })}
                    />
                    <button type="button" className="font-bold" style={{ color: "var(--red)" }} onClick={() => removeItem(i)}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
AttributesEditor.propTypes = { attributes: PropTypes.array, onChange: PropTypes.func.isRequired };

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
          { key: "attributes", label: "Attributes" },
        ]}
        active={tab}
        onSelect={setTab}
      />

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Images — con selector de foto de perfil */}
          <div>
            <p className="text-xs mb-2" style={{ color: "var(--text3)" }}>
              Select one image as the player&apos;s profile photo.
            </p>
            <DocImageGallery
              imageUrls={imageUrls}
              imageKeys={data.imageKeys}
              profileImageKey={data.profileImageKey}
              onSelectProfile={(key) => onChange({ ...data, profileImageKey: key })}
            />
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

      {tab === "attributes" && (
        <AttributesEditor
          attributes={data.attributes ?? []}
          onChange={(attributes) => onChange({ ...data, attributes })}
        />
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
  { key: "competition", label: "Competition (required to create the match)" },
  { key: "venue", label: "Venue" },
  { key: "matchNumber", label: "Match Number", type: "number" },
  { key: "homeScore", label: "Home Score", type: "number" },
  { key: "awayScore", label: "Away Score", type: "number" },
  { key: "homeCoach", label: "Home Coach" },
  { key: "awayCoach", label: "Away Coach" },
];

/* Oficiales del partido (informativos — el backend no los persiste hoy). */
const MATCH_OFFICIALS_FIELDS = [
  { key: "referee", label: "Referee" },
  { key: "assistantReferee1", label: "Assistant Referee 1" },
  { key: "assistantReferee2", label: "Assistant Referee 2" },
  { key: "fourthOfficial", label: "Fourth Official" },
  { key: "matchCommissioner", label: "Match Commissioner" },
];

const MATCH_LINEUP_ROLE_OPTIONS = [
  { value: "", label: "—" },
  { value: "T", label: "T (Starter)" },
  { value: "R", label: "R (Sub)" },
  { value: "GK", label: "GK (Goalkeeper)" },
  { value: "C", label: "C (Captain)" },
];

const LINEUP_COLUMNS = [
  { key: "shirtNumber", label: "#", type: "number" },
  { key: "name", label: "Player Name" },
  { key: "role", label: "Role", type: "select", options: MATCH_LINEUP_ROLE_OPTIONS },
];

const TEAM_SIDE_OPTIONS = [
  { value: "HOME", label: "Home" },
  { value: "AWAY", label: "Away" },
];

const GOAL_COLUMNS = [
  { key: "minute", label: "Min", type: "number" },
  { key: "playerName", label: "Player" },
  { key: "team", label: "Team", type: "select", options: TEAM_SIDE_OPTIONS },
];

const CARD_COLUMNS = [
  { key: "minute", label: "Min", type: "number" },
  { key: "playerName", label: "Player" },
  { key: "team", label: "Team", type: "select", options: TEAM_SIDE_OPTIONS },
];

const SUB_COLUMNS = [
  { key: "minute", label: "Min", type: "number" },
  { key: "playerIn", label: "In" },
  { key: "playerOut", label: "Out" },
  { key: "team", label: "Team", type: "select", options: TEAM_SIDE_OPTIONS },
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
        <div className="flex flex-col gap-6">
          {!data.competition?.trim() && (
            <div className="p-2 rounded text-xs" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)", color: "var(--text2)" }}>
              Competition is empty — the match won&apos;t be created without it. Fill it in to proceed.
            </div>
          )}
          <DynamicForm fields={MATCH_META_FIELDS} values={data} onChange={updateField} />
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>
              Officials <span className="text-xs font-normal" style={{ color: "var(--text3)" }}>(informational — not persisted)</span>
            </h4>
            <DynamicForm fields={MATCH_OFFICIALS_FIELDS} values={data} onChange={updateField} />
          </div>
        </div>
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
        <div className="flex flex-col gap-6">
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Goals</h4>
            <EditableTable columns={GOAL_COLUMNS} {...makeTableHandlers("goals")} />
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Yellow Cards</h4>
            <EditableTable columns={CARD_COLUMNS} {...makeTableHandlers("yellowCards")} />
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Red Cards</h4>
            <EditableTable columns={CARD_COLUMNS} {...makeTableHandlers("redCards")} />
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Substitutions</h4>
            <EditableTable columns={SUB_COLUMNS} {...makeTableHandlers("substitutions")} />
          </div>
        </div>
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

/* ─── SQUAD_LIST Review ──────────────────────────────────────────────────── */

const POSITION_OPTIONS = [
  { value: "", label: "—" },
  { value: "GOALKEEPER", label: "Goalkeeper" },
  { value: "DEFENDER", label: "Defender" },
  { value: "MIDFIELDER", label: "Midfielder" },
  { value: "FORWARD", label: "Forward" },
];

const ROLE_OPTIONS = [
  { value: "", label: "—" },
  { value: "T", label: "T (Starter)" },
  { value: "R", label: "R (Sub)" },
];

const SQUAD_PLAYER_COLUMNS = [
  { key: "shirtNumber", label: "#", type: "number" },
  { key: "name", label: "Player Name" },
  { key: "role", label: "Role", type: "select", options: ROLE_OPTIONS },
  { key: "position", label: "Position", type: "select", options: POSITION_OPTIONS },
  { key: "isGoalkeeper", label: "GK", type: "checkbox" },
  { key: "dateOfBirth", label: "DOB", type: "date" },
];

/** Tabla editable de jugadores para un equipo del squad. */
const SquadTeamPlayers = ({ title, coach, players, onChangePlayers, onChangeCoach }) => {
  const updateRow = (idx, key, val) => {
    const arr = [...(players ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChangePlayers(arr);
  };
  const addRow = () => onChangePlayers([...(players ?? []), {}]);
  const removeRow = (idx) => onChangePlayers((players ?? []).filter((_, i) => i !== idx));

  return (
    <div>
      {title && <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>{title}</h4>}
      {onChangeCoach && (
        <div className="mb-3">
          <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>Coach</label>
          <input className="dash-input w-full max-w-xs" value={coach ?? ""} onChange={(e) => onChangeCoach(e.target.value)} />
        </div>
      )}
      <EditableTable columns={SQUAD_PLAYER_COLUMNS} rows={players ?? []} onChange={updateRow} onAdd={addRow} onRemove={removeRow} />
    </div>
  );
};
SquadTeamPlayers.propTypes = {
  title: PropTypes.string,
  coach: PropTypes.string,
  players: PropTypes.array,
  onChangePlayers: PropTypes.func.isRequired,
  onChangeCoach: PropTypes.func,
};

/**
 * Review de SQUAD_LIST. Soporta dos formas:
 *  - un equipo:  { teamName, coach, players }
 *  - dos equipos:{ homeTeam:{teamName,coach,players}, awayTeam:{...} }
 */
const SquadListReview = ({ data, onChange }) => {
  const twoTeams = !!(data?.homeTeam || data?.awayTeam);

  if (twoTeams) {
    const updateSide = (side, patch) => onChange({ ...data, [side]: { ...(data[side] ?? {}), ...patch } });
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SquadTeamPlayers
          title={data.homeTeam?.teamName || "Home Team"}
          coach={data.homeTeam?.coach}
          players={data.homeTeam?.players}
          onChangePlayers={(players) => updateSide("homeTeam", { players })}
          onChangeCoach={(coach) => updateSide("homeTeam", { coach })}
        />
        <SquadTeamPlayers
          title={data.awayTeam?.teamName || "Away Team"}
          coach={data.awayTeam?.coach}
          players={data.awayTeam?.players}
          onChangePlayers={(players) => updateSide("awayTeam", { players })}
          onChangeCoach={(coach) => updateSide("awayTeam", { coach })}
        />
      </div>
    );
  }

  return (
    <SquadTeamPlayers
      title={data.teamName || "Team"}
      coach={data.coach}
      players={data.players}
      onChangePlayers={(players) => onChange({ ...data, players })}
      onChangeCoach={(coach) => onChange({ ...data, coach })}
    />
  );
};
SquadListReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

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
const ReferenceResolver = ({ references, resolved, onResolve }) => {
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
            initialName={ref.initialName ?? ""}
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

/**
 * Resuelve los jugadores del acta (lineups + eventos) para el playerMap.
 * Es opcional y reuse-only: si un jugador no se resuelve, el backend lo crea
 * por nombre (lineups) o descarta el evento (events). No bloquea el approve.
 * `playerResolved` es { [lowerName]: resolution|null }.
 */
const PlayerMapResolver = ({ playerNames, playerResolved, onResolve }) => {
  if (playerNames.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        Optional: link players to existing records so events (goals, cards, subs)
        attach to them. Unresolved players still appear in the lineup by name.
      </p>
      {playerNames.map(({ name }) => {
        const key = name.toLowerCase();
        return (
          <EntitySearch
            key={key}
            label={name}
            initialName={name}
            searchFn={searchPlayers}
            getLabel={(p) => `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || p.id}
            value={playerResolved[key] ?? null}
            allowCreate={false}
            onResolved={(r) => onResolve(key, r)}
          />
        );
      })}
    </div>
  );
};
PlayerMapResolver.propTypes = {
  playerNames: PropTypes.array.isRequired,
  playerResolved: PropTypes.object.isRequired,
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
  const [playerResolved, setPlayerResolved] = useState({}); // { [lowerName]: resolution|null }
  const [resolveError, setResolveError] = useState(null);

  const imageUrls = extracted?.imageUrls ?? [];

  /* Referencias a resolver (dinámicas para SQUAD_LIST de 1 o 2 equipos). */
  const references = useMemo(
    () => resolveReferences(document.documentType, formData),
    [document.documentType, formData],
  );

  /* Equipos únicos de caps/achievements (solo PLAYER_CV) para el teamMap. */
  const teamNames = useMemo(
    () => (document.documentType === "PLAYER_CV" ? collectTeamNames(formData) : []),
    [document.documentType, formData],
  );

  /* Jugadores únicos de lineups/eventos (solo MATCH_SHEET) para el playerMap. */
  const playerNames = useMemo(
    () => (document.documentType === "MATCH_SHEET" ? collectPlayerNames(formData) : []),
    [document.documentType, formData],
  );

  const handleResolve = (refKey, resolution) => {
    setResolved((prev) => ({ ...prev, [refKey]: resolution }));
  };

  const handlePlayerResolve = (key, resolution) => {
    setPlayerResolved((prev) => ({ ...prev, [key]: resolution }));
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
        const id = await materializeTeam(r, ref.initialName);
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

    /* playerMap: nombre (tal cual en lineup/evento) → UUID (reuse-only). */
    if (playerNames.length > 0) {
      const playerMap = {};
      for (const { name } of playerNames) {
        const r = playerResolved[name.toLowerCase()];
        if (r?.action === "reuse" && r.id) playerMap[name] = r.id;
      }
      if (Object.keys(playerMap).length > 0) {
        out.playerMap = JSON.stringify(playerMap);
      }
    }

    return out;
  };

  const handleApprove = async () => {
    setResolveError(null);
    if (!canApprove) return;
    try {
      const resolvedReferences = await buildResolvedReferences();
      const correctedData = denormalizeExtracted(formData, document.documentType);

      /* Default: si no se eligió foto de perfil y hay imágenes, usar la primera. */
      if (
        document.documentType === "PLAYER_CV" &&
        !correctedData.profileImageKey &&
        Array.isArray(correctedData.imageKeys) &&
        correctedData.imageKeys.length > 0
      ) {
        correctedData.profileImageKey = correctedData.imageKeys[0];
      }

      await review.mutateAsync({
        documentId: document.id,
        decision: "APPROVED",
        notes,
        correctedData,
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
      case "SQUAD_LIST":
        return <SquadListReview data={formData} onChange={setFormData} />;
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

        {/* Player map — jugadores de lineups & eventos (MATCH_SHEET) */}
        {playerNames.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.playerMap", "Players in Lineups & Events")}
              </h4>
              <Badge variant="dim">optional</Badge>
            </div>
            <PlayerMapResolver
              playerNames={playerNames}
              playerResolved={playerResolved}
              onResolve={handlePlayerResolve}
            />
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
