import { useState, useMemo, useId, useCallback } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DateFieldInput from "../../../components/molecules/DateFieldInput";
import { useReviewDocument, useReclassifyDocument } from "../hooks/useIngest";
import EntitySearch from "./EntitySearch";
import ProfilePhotoCropper from "./ProfilePhotoCropper";
import {
  searchTeams,
  searchReferees,
  searchStadiums,
  searchPlayers,
  searchFederations,
  createTeam,
  fetchDocument,
} from "../api/ingestApi";
import { competitionScopeReferences } from "../utils/competitionScope";
import Icon from "../../../components/atoms/Icon";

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
  if (documentType === "ACADEMY") {
    const hasCountryCode = /^[A-Za-z]{2}$/.test(String(data?.countryCode ?? "").trim());
    return [
      // If OCR only provided a country name, the federation supplies the ISO
      // country used by the backend to persist the academy.
      {
        key: "federationId",
        label: "Federation",
        kind: "federation",
        initialName: data?.countryName ?? "",
        required: !hasCountryCode,
      },
      { key: "seniorTeam", label: "Senior team", kind: "team", initialName: data?.seniorTeam ?? "", required: false },
    ];
  }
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
  federation: searchFederations,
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

/* ─── Recolección de equipos para teamMap (REFEREE_APPOINTMENT) ──────────── */
/*
 * Cada match referencia dos equipos por nombre (homeTeam/awayTeam). El teamMap
 * (nombre→UUID) es necesario para crear el partido: el backend omite los matches
 * cuyos equipos no resuelvan. Deduplicado case-insensitive.
 */
function collectAppointmentTeamNames(data) {
  const byKey = new Map();
  const add = (raw) => {
    const name = String(raw ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, { name });
  };

  (data.matches ?? []).forEach((m) => { add(m.homeTeam); add(m.awayTeam); });

  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* ─── Recolección de árbitros para refereeMap ────────────────────────────── */
/*
 * REFEREE_APPOINTMENT: nombres de los oficiales de cada match (campos de rol) y
 * de officials[].name.
 * REFEREE_EVALUATION: nombres de officials[].name.
 * El refereeMap (nombre→UUID) es opcional en appointment y necesario en
 * evaluation (los oficiales sin refereeId se omiten). Deduplicado case-insensitive.
 */
function collectAppointmentRefereeNames(data) {
  const byKey = new Map();
  const add = (raw) => {
    const name = String(raw ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, { name });
  };

  const ROLE_FIELDS = ["mainReferee", "assistant1", "assistant2", "reserveReferee", "commissioner", "refereeAssessor"];
  (data.matches ?? []).forEach((m) => {
    ROLE_FIELDS.forEach((f) => add(m[f]));
    (m.officials ?? []).forEach((o) => add(o.name));
  });

  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function collectEvaluationOfficialNames(data) {
  const byKey = new Map();
  (data.officials ?? []).forEach((o) => {
    const name = String(o?.name ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, { name });
  });
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* ─── Recolección de países (REFEREE_LIST) ───────────────────────────────── */
/*
 * El backend lee federationId de CADA fila. Para no resolver 76 árbitros uno a
 * uno, resolvemos una vez por país único y aplicamos a todas sus filas.
 */
function collectRefereeCountries(data) {
  const byKey = new Map();
  (data.referees ?? []).forEach((r) => {
    const name = String(r?.country ?? "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, { name });
  });
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* ─── Shared components ──────────────────────────────────────────────────── */

const DynamicForm = ({ fields, values, onChange }) => (
  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
    {fields.map((f) => (
      <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
        <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>{f.label}</label>
        {f.type === "date" ? (
          <DateFieldInput
            className="dash-input w-full"
            value={values[f.key] ?? ""}
            onChange={(iso) => onChange(f.key, iso)}
          />
        ) : (
          <input
            type={f.type || "text"}
            className="dash-input w-full"
            value={values[f.key] ?? ""}
            onChange={(e) => onChange(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)}
          />
        )}
      </div>
    ))}
  </div>
);
DynamicForm.propTypes = { fields: PropTypes.array.isRequired, values: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

/** Tabla editable con botón "Add row". */
const EditableTable = ({ columns, rows, onChange, onAdd, onRemove }) => {
  const uid = useId().replace(/:/g, "");
  const datalistId = (key) => `${uid}-${key}`;

  return (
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
                    ) : col.type === "datalist" ? (
                      /* Texto libre con sugerencias: acepta cualquier valor (p. ej. roles
                         de documentos en cualquier idioma) sin perder lo que venga del OCR. */
                      <input
                        type="text"
                        list={datalistId(col.key)}
                        className="dash-input w-full text-xs"
                        value={row[col.key] ?? ""}
                        onChange={(e) => onChange(rowIdx, col.key, e.target.value)}
                      />
                    ) : col.type === "date" ? (
                      <DateFieldInput
                        className="dash-input w-full text-xs"
                        value={row[col.key] ?? ""}
                        onChange={(iso) => onChange(rowIdx, col.key, iso)}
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
      {/* Sugerencias para columnas tipo datalist (una por columna). */}
      {columns.filter((c) => c.type === "datalist").map((c) => (
        <datalist key={c.key} id={datalistId(c.key)}>
          {(c.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </datalist>
      ))}
      <button type="button" className="dash-btn dash-btn-o text-xs mt-2" onClick={onAdd}>+ Add row</button>
    </div>
  );
};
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
          {selected ? <><Icon name="check" size={13} /> Profile photo</> : "Use as profile photo"}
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
const DocImageGallery = ({ imageUrls, imageKeys, profileImageKey, onSelectProfile, croppedProfile }) => {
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
        /* La imagen elegida como perfil se muestra YA recortada (no la original),
           para que el admin vea exactamente la foto que se guardará. */
        const isCropped = croppedProfile?.key === key && !!croppedProfile?.dataUrl;
        return (
          <DocImage
            key={key ?? i}
            url={isCropped ? croppedProfile.dataUrl : url}
            index={i}
            selectable={selectable && !!key}
            selected={selectable && key === profileImageKey}
            onSelect={() => onSelectProfile(url, key)}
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
  croppedProfile: PropTypes.shape({ key: PropTypes.string, dataUrl: PropTypes.string }),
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
  { key: "phone", label: "Phone", type: "tel" },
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

const PlayerCvReview = ({ data, onChange, imageUrls, onCropProfile, croppedProfile, onResetCrop }) => {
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
              Select one image as the player&apos;s profile photo — the crop tool will open.
            </p>
            {croppedProfile?.dataUrl && (
              <div className="mb-3 flex flex-col items-center gap-2">
                <img
                  src={croppedProfile.dataUrl}
                  alt="Cropped profile photo preview"
                  className="rounded"
                  style={{ maxWidth: 220, maxHeight: 300, width: "auto", height: "auto", objectFit: "contain", border: "2px solid var(--green)" }}
                />
                <span className="text-xs" style={{ color: "var(--green)" }}>
                  Cropped profile photo preview
                </span>
              </div>
            )}
            <DocImageGallery
              imageUrls={imageUrls}
              imageKeys={data.imageKeys}
              profileImageKey={data.profileImageKey}
              croppedProfile={croppedProfile}
              onSelectProfile={(url, key) => onCropProfile?.(url, key)}
            />
            {croppedProfile?.key && (
              <div
                className="mt-2 p-2 rounded flex items-center gap-2"
                style={{ background: "var(--card2)", border: "1px solid var(--green)" }}
              >
                <span className="text-xs" style={{ color: "var(--green)" }}>
                  <Icon name="check" size={13} /> Cropped profile photo ready
                </span>
                <button
                  type="button"
                  className="dash-btn dash-btn-o text-xs ml-auto"
                  onClick={onResetCrop}
                >
                  Reset crop
                </button>
              </div>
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

      {tab === "attributes" && (
        <AttributesEditor
          attributes={data.attributes ?? []}
          onChange={(attributes) => onChange({ ...data, attributes })}
        />
      )}
    </div>
  );
};
PlayerCvReview.propTypes = {
  data: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  imageUrls: PropTypes.array.isRequired,
  onCropProfile: PropTypes.func,
  croppedProfile: PropTypes.shape({ key: PropTypes.string, dataUrl: PropTypes.string }),
  onResetCrop: PropTypes.func,
};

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

/* ─── REFEREE_APPOINTMENT Review ─────────────────────────────────────────── */

const APPOINTMENT_OFFICIAL_ROLE_OPTIONS = [
  { value: "", label: "—" },
  { value: "REFEREE", label: "Referee" },
  { value: "ASSISTANT_1", label: "Assistant 1" },
  { value: "ASSISTANT_2", label: "Assistant 2" },
  { value: "FOURTH_OFFICIAL", label: "Fourth Official" },
  { value: "COMMISSIONER", label: "Commissioner" },
  { value: "REFEREE_ASSESSOR", label: "Referee Assessor" },
];

const APPOINTMENT_OFFICIALS_COLUMNS = [
  { key: "role", label: "Role", type: "datalist", options: APPOINTMENT_OFFICIAL_ROLE_OPTIONS },
  { key: "name", label: "Name" },
  { key: "country", label: "Country" },
  { key: "email", label: "Email" },
  { key: "region", label: "Region" },
];

const APPOINTMENT_MATCH_FIELDS = [
  { key: "matchNumber", label: "Match Number", type: "number" },
  { key: "date", label: "Date", type: "date" },
  { key: "time", label: "Time" },
  { key: "venue", label: "Venue" },
  { key: "homeTeam", label: "Home Team" },
  { key: "awayTeam", label: "Away Team" },
];

const APPOINTMENT_CREW_FIELDS = [
  { key: "mainReferee", label: "Referee" },
  { key: "assistant1", label: "Assistant 1" },
  { key: "assistant2", label: "Assistant 2" },
  { key: "reserveReferee", label: "Fourth Official / Reserve" },
  { key: "commissioner", label: "Commissioner" },
  { key: "refereeAssessor", label: "Referee Assessor" },
];

/**
 * Review de REFEREE_APPOINTMENT: cabecera de competición + una tarjeta por
 * partido (metadata, cuerpo arbitral y detalle de oficiales con país/email).
 */
const RefereeAppointmentReview = ({ data, onChange }) => {
  const updateMatch = (idx, key, val) => {
    const arr = [...(data.matches ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, matches: arr });
  };
  const addMatch = () => onChange({ ...data, matches: [...(data.matches ?? []), {}] });
  const removeMatch = (idx) => onChange({ ...data, matches: (data.matches ?? []).filter((_, i) => i !== idx) });

  const updateOfficial = (mIdx, oIdx, key, val) => {
    const arr = [...(data.matches ?? [])];
    const officials = [...(arr[mIdx].officials ?? [])];
    officials[oIdx] = { ...officials[oIdx], [key]: val };
    arr[mIdx] = { ...arr[mIdx], officials };
    onChange({ ...data, matches: arr });
  };
  const addOfficial = (mIdx) => {
    const arr = [...(data.matches ?? [])];
    arr[mIdx] = { ...arr[mIdx], officials: [...(arr[mIdx].officials ?? []), {}] };
    onChange({ ...data, matches: arr });
  };
  const removeOfficial = (mIdx, oIdx) => {
    const arr = [...(data.matches ?? [])];
    arr[mIdx] = { ...arr[mIdx], officials: (arr[mIdx].officials ?? []).filter((_, i) => i !== oIdx) };
    onChange({ ...data, matches: arr });
  };

  return (
    <div className="flex flex-col gap-6">
      <DynamicForm
        fields={[{ key: "competition", label: "Competition", wide: true }]}
        values={data}
        onChange={(key, val) => onChange({ ...data, [key]: val })}
      />

      {(data.matches ?? []).length === 0 && (
        <p className="text-xs" style={{ color: "var(--text3)" }}>No matches extracted.</p>
      )}

      {(data.matches ?? []).map((m, idx) => (
        <div key={idx} className="p-3 rounded" style={{ background: "var(--card2)", border: "1px solid var(--border)" }}>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
              Match {m.matchNumber ?? idx + 1}
            </h4>
            <button type="button" className="text-xs" style={{ color: "var(--red)" }} onClick={() => removeMatch(idx)}>Remove match</button>
          </div>

          <DynamicForm fields={APPOINTMENT_MATCH_FIELDS} values={m} onChange={(key, val) => updateMatch(idx, key, val)} />

          <h5 className="text-xs font-semibold mt-4 mb-1" style={{ color: "var(--text2)" }}>Officials</h5>
          <DynamicForm fields={APPOINTMENT_CREW_FIELDS} values={m} onChange={(key, val) => updateMatch(idx, key, val)} />

          {(m.officials ?? []).length > 0 && (
            <div className="mt-4">
              <h5 className="text-xs font-semibold mb-1" style={{ color: "var(--text2)" }}>Officials detail (country / email)</h5>
              <EditableTable
                columns={APPOINTMENT_OFFICIALS_COLUMNS}
                rows={m.officials ?? []}
                onChange={(oIdx, key, val) => updateOfficial(idx, oIdx, key, val)}
                onAdd={() => addOfficial(idx)}
                onRemove={(oIdx) => removeOfficial(idx, oIdx)}
              />
            </div>
          )}
        </div>
      ))}

      <button type="button" className="dash-btn dash-btn-o text-xs self-start" onClick={addMatch}>+ Add match</button>

      <p className="text-xs" style={{ color: "var(--text3)" }}>
        Note: kick-off time is shown for reference, but the backend currently stores only the date.
      </p>
    </div>
  );
};
RefereeAppointmentReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

/* ─── REFEREE_LIST Review ────────────────────────────────────────────────── */

const REFEREE_ROLE_OPTIONS = [
  { value: "", label: "—" },
  { value: "REFEREE", label: "Referee" },
  { value: "ASSISTANT_REFEREE", label: "Assistant Referee" },
  { value: "INSTRUCTOR", label: "Instructor" },
  { value: "COMMISSIONER", label: "Commissioner" },
  { value: "VIDEO_MATCH_OFFICIAL", label: "Video Match Official" },
  { value: "VAR_TECHNICIAN", label: "VAR Technician" },
  { value: "COMMITTEE", label: "Committee Member" },
  { value: "CAF_STAFF", label: "CAF Staff" },
  { value: "PHYSIOTHERAPIST", label: "Physiotherapist" },
  { value: "OTHER", label: "Other" },
];

const GENDER_OPTIONS = [
  { value: "", label: "—" },
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
];

const REFEREE_LIST_COLUMNS = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "fullName", label: "Full Name" },
  { key: "country", label: "Country" },
  /* Texto libre + sugerencias: el rol puede venir de cualquier sección/idioma. */
  { key: "role", label: "Role", type: "datalist", options: REFEREE_ROLE_OPTIONS },
  { key: "gender", label: "Gender", type: "select", options: GENDER_OPTIONS },
  { key: "isFifaBadge", label: "FIFA", type: "checkbox" },
];

/**
 * Review de REFEREE_LIST (padrón/registro de oficiales). Se importan TODAS las
 * secciones (árbitros, asistentes, instructores, comité, staff CAF…): cada fila
 * se convierte en un árbitro al aprobar. La federación se resuelve aparte, por
 * país, y se inyecta en cada fila como federationId.
 */
const RefereeListReview = ({ data, onChange }) => {
  const updateReferee = (idx, key, val) => {
    const arr = [...(data.referees ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, referees: arr });
  };
  const addReferee = () => onChange({ ...data, referees: [...(data.referees ?? []), {}] });
  const removeReferee = (idx) => onChange({ ...data, referees: (data.referees ?? []).filter((_, i) => i !== idx) });

  return (
    <div className="flex flex-col gap-4">
      <DynamicForm
        fields={[{ key: "title", label: "Title", wide: true }]}
        values={data}
        onChange={(key, val) => onChange({ ...data, [key]: val })}
      />
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        All sections are imported (referees, assistants, instructors, committee, CAF staff…).
        Each row becomes a referee record on approval.
      </p>
      <EditableTable
        columns={REFEREE_LIST_COLUMNS}
        rows={data.referees ?? []}
        onChange={updateReferee}
        onAdd={addReferee}
        onRemove={removeReferee}
      />
    </div>
  );
};
RefereeListReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

/* ─── REFEREE_EVALUATION Review ──────────────────────────────────────────── */

const EVALUATION_ROLE_OPTIONS = [
  { value: "", label: "—" },
  { value: "REFEREE", label: "Referee" },
  { value: "ASSISTANT_1", label: "Assistant 1" },
  { value: "ASSISTANT_2", label: "Assistant 2" },
  { value: "FOURTH_OFFICIAL", label: "Fourth Official" },
];

const EVALUATION_HEADER_FIELDS = [
  { key: "competition", label: "Competition" },
  { key: "matchNumber", label: "Match Number", type: "number" },
  { key: "matchDate", label: "Match Date", type: "date" },
  { key: "venue", label: "Venue" },
  { key: "homeTeam", label: "Home Team" },
  { key: "awayTeam", label: "Away Team" },
];

const EVALUATION_OFFICIALS_COLUMNS = [
  { key: "role", label: "Role", type: "datalist", options: EVALUATION_ROLE_OPTIONS },
  { key: "name", label: "Name" },
  { key: "finalScore", label: "Final", type: "number" },
  { key: "gameControl", label: "Game Control", type: "number" },
  { key: "ruleApplication", label: "Rules", type: "number" },
  { key: "positioning", label: "Positioning", type: "number" },
  { key: "communication", label: "Communication", type: "number" },
  { key: "physicalCondition", label: "Physical", type: "number" },
];

/**
 * Review de REFEREE_EVALUATION (informe del evaluador). Cabecera del partido,
 * enlace opcional (matchId/evaluatorId) y una fila por oficial con su nota
 * final, competencias y comentarios cualitativos (textarea por oficial).
 */
const RefereeEvaluationReview = ({ data, onChange }) => {
  const updateOfficial = (idx, key, val) => {
    const arr = [...(data.officials ?? [])];
    arr[idx] = { ...arr[idx], [key]: val };
    onChange({ ...data, officials: arr });
  };
  const addOfficial = () => onChange({ ...data, officials: [...(data.officials ?? []), {}] });
  const removeOfficial = (idx) => onChange({ ...data, officials: (data.officials ?? []).filter((_, i) => i !== idx) });

  return (
    <div className="flex flex-col gap-6">
      <DynamicForm fields={EVALUATION_HEADER_FIELDS} values={data} onChange={(key, val) => onChange({ ...data, [key]: val })} />

      <div>
        <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Match link (optional)</h4>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
          <div>
            <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>Match ID</label>
            <input className="dash-input w-full" value={data.matchId ?? ""} onChange={(e) => onChange({ ...data, matchId: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>Evaluator ID</label>
            <input className="dash-input w-full" value={data.evaluatorId ?? ""} onChange={(e) => onChange({ ...data, evaluatorId: e.target.value })} />
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--text1)" }}>Officials</h4>
        <EditableTable
          columns={EVALUATION_OFFICIALS_COLUMNS}
          rows={data.officials ?? []}
          onChange={updateOfficial}
          onAdd={addOfficial}
          onRemove={removeOfficial}
        />
        <div className="flex flex-col gap-3 mt-4">
          {(data.officials ?? []).map((o, idx) => (
            <div key={idx}>
              <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
                Notes — {o.name || `official ${idx + 1}`}
              </label>
              <textarea
                className="dash-input w-full text-xs"
                rows={2}
                value={o.notes ?? ""}
                onChange={(e) => updateOfficial(idx, "notes", e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
RefereeEvaluationReview.propTypes = { data: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };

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
            getLabel={ref.kind === "federation" ? (f) => [f.name, f.country?.name].filter(Boolean).join(" — ") : undefined}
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

/**
 * Resuelve los árbitros referenciados por nombre (refereeMap). Es reuse-only:
 * si un árbitro no se resuelve, el backend lo busca por nombre o, en su defecto,
 * omite esa designación/evaluación. `refereeResolved` es { [lowerName]: res|null }.
 */
const RefereeMapResolver = ({ refereeNames, refereeResolved, onResolve, required = false }) => {
  if (refereeNames.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        {required
          ? "Link each official to an existing referee. Officials left unresolved are skipped when creating the evaluations."
          : "Optional: link each official to an existing referee so the assignment stores its id. Unresolved names are kept as text."}
      </p>
      {refereeNames.map(({ name }) => {
        const key = name.toLowerCase();
        return (
          <EntitySearch
            key={key}
            label={name}
            initialName={name}
            searchFn={searchReferees}
            getLabel={(r) => `${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || r.id}
            value={refereeResolved[key] ?? null}
            required={required}
            allowCreate={false}
            onResolved={(r) => onResolve(key, r)}
          />
        );
      })}
    </div>
  );
};
RefereeMapResolver.propTypes = {
  refereeNames: PropTypes.array.isRequired,
  refereeResolved: PropTypes.object.isRequired,
  onResolve: PropTypes.func.isRequired,
  required: PropTypes.bool,
};

/**
 * Resuelve una federación por país único (REFEREE_LIST). El backend lee
 * federationId de cada fila, así que resolvemos una vez por país y aplicamos el
 * id a todas sus filas al aprobar. `resolved` es { [lowerCountry]: res|null }.
 */
/**
 * Ámbito de la competición para actas y designaciones. Es opcional: si el
 * revisor no elige federación, el backend no asigna país/federación y la
 * competición queda internacional/pendiente. Nunca se infiere desde nombres.
 */
const CompetitionScopeResolver = ({ value, onResolved }) => (
  <div className="flex flex-col gap-2">
    <p className="text-xs" style={{ color: "var(--text3)" }}>
      Optional. Select the national federation only for a domestic competition.
      Leave empty for CAF/FIFA/CECAFA or when the scope is not clear.
    </p>
    <EntitySearch
      label="Competition federation"
      initialName=""
      searchFn={searchFederations}
      getLabel={(f) => [f.name, f.country?.name].filter(Boolean).join(" — ")}
      value={value}
      onResolved={onResolved}
      allowCreate={false}
    />
  </div>
);
CompetitionScopeResolver.propTypes = {
  value: PropTypes.object,
  onResolved: PropTypes.func.isRequired,
};

const CountryFederationResolver = ({ countries, resolved, onResolve }) => {
  if (countries.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        Optional: link each country to its federation. Rows without a federation are
        still created, using only their nationality.
      </p>
      {countries.map(({ name }) => {
        const key = name.toLowerCase();
        return (
          <EntitySearch
            key={key}
            label={name}
            initialName={name}
            searchFn={searchFederations}
            getLabel={(f) => f.name}
            value={resolved[key] ?? null}
            allowCreate={false}
            onResolved={(r) => onResolve(key, r)}
          />
        );
      })}
    </div>
  );
};
CountryFederationResolver.propTypes = {
  countries: PropTypes.array.isRequired,
  resolved: PropTypes.object.isRequired,
  onResolve: PropTypes.func.isRequired,
};

/**
 * Resuelve los equipos de las designaciones (REFEREE_APPOINTMENT, teamMap).
 * Permite reutilizar o CREAR el equipo (con federación), como en MATCH_SHEET:
 * sin resolver, el backend omite el partido. `resolved` es
 * { [lowerName]: resolution|null }.
 */
const AppointmentTeamResolver = ({ teamNames, teamResolved, onResolve }) => {
  const setFederationFor = (key, federation) => {
    const current = teamResolved[key];
    if (!current) return;
    onResolve(key, { ...current, fields: { ...(current.fields ?? {}), federation } });
  };

  if (teamNames.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        Link each team to an existing record, or create it if it does not exist.
        Matches whose teams are not resolved are skipped when creating the appointments.
      </p>
      {teamNames.map(({ name }) => {
        const key = name.toLowerCase();
        const resolution = teamResolved[key] ?? null;
        const isCreate = resolution?.action === "create";
        return (
          <EntitySearch
            key={key}
            label={name}
            initialName={name}
            searchFn={searchTeams}
            value={resolution}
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
AppointmentTeamResolver.propTypes = {
  teamNames: PropTypes.array.isRequired,
  teamResolved: PropTypes.object.isRequired,
  onResolve: PropTypes.func.isRequired,
};

/* ─── ACADEMY Review ─────────────────────────────────────────────────────── */

const ACADEMY_FIELDS = [
  { key: "name", label: "Academy name", wide: true },
  { key: "countryCode", label: "Country code (ISO2)" },
  { key: "countryName", label: "Country name" },
  { key: "city", label: "City / base" },
  { key: "founded", label: "Founded (year)", type: "number" },
  { key: "founder", label: "Founder / owner" },
  { key: "website", label: "Website" },
  { key: "gender", label: "Gender" },
  { key: "ageGroups", label: "Age groups (e.g. 13,15,17)" },
  { key: "seniorTeam", label: "Senior team" },
  { key: "description", label: "Description", wide: true },
];

const AcademyReview = ({ data, onChange }) => {
  const updateField = (key, value) => onChange({ ...data, [key]: value });
  const ageText = Array.isArray(data.ageGroups) ? data.ageGroups.join(",") : "";
  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs" style={{ color: "var(--text3)" }}>
        An academy is an institution, not necessarily a club. Resolve its federation and, only
        when the document explicitly links one, its senior team.
      </p>
      <DynamicForm
        fields={ACADEMY_FIELDS.filter((f) => f.key !== "ageGroups")}
        values={data}
        onChange={updateField}
      />
      <div>
        <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
          Age groups (comma-separated)
        </label>
        <input
          className="dash-input w-full"
          value={ageText}
          placeholder="13,15,17,19"
          onChange={(e) => {
            const ages = e.target.value
              .split(",")
              .map((v) => Number(v.trim()))
              .filter((n) => Number.isInteger(n) && n > 0);
            onChange({ ...data, ageGroups: ages });
          }}
        />
      </div>
    </div>
  );
};
AcademyReview.propTypes = {
  data: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
};

/* ─── ReviewPanel ────────────────────────────────────────────────────────── */

/**
 * Panel de revisión para documentos con status REVIEW.
 * Renderiza UI específica por documentType con tabs y tablas editables.
 */
const ReviewPanel = ({ document, onComplete }) => {
  const { t } = useTranslation();
  const review = useReviewDocument();
  const reclassify = useReclassifyDocument();

  const DOCUMENT_TYPE_OPTIONS = [
    "ACADEMY", "COACH_PROFILE", "MATCH_SHEET", "PLAYER_CV", "REFEREE_APPOINTMENT",
    "REFEREE_EVALUATION", "REFEREE_LIST", "REFEREE_PROFILE", "SQUAD_LIST", "TRANSFER_DOC", "UNCLASSIFIED",
  ];
  const [selectedType, setSelectedType] = useState(document.documentType);

  const handleReclassify = async () => {
    if (selectedType === document.documentType) return;
    setResolveError(null);
    try {
      await reclassify.mutateAsync({ documentId: document.id, documentType: selectedType });
      onComplete?.(); // el documento vuelve a LLM_PROCESSING; se cierra el panel
    } catch (e) {
      setResolveError(e.message || "Could not reclassify the document.");
    }
  };

  const extracted = useMemo(() => {
    if (!document.extractedData) return {};
    const raw = typeof document.extractedData === "string"
      ? JSON.parse(document.extractedData)
      : document.extractedData;
    return normalizeExtracted(raw, document.documentType);
  }, [document.extractedData, document.documentType]);

  const [formData, setFormData] = useState(extracted);
  const [showRawText, setShowRawText] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(extracted, null, 2));
  const [notes, setNotes] = useState("");
  const [resolved, setResolved] = useState({}); // { [refKey]: resolution|null }
  const [teamResolved, setTeamResolved] = useState({}); // { [lowerName]: resolution|null }
  const [playerResolved, setPlayerResolved] = useState({}); // { [lowerName]: resolution|null }
  const [refereeResolved, setRefereeResolved] = useState({}); // { [lowerName]: resolution|null }
  const [appointmentTeamResolved, setAppointmentTeamResolved] = useState({}); // { [lowerName]: resolution|null }
  const [countryFederation, setCountryFederation] = useState({}); // { [lowerCountry]: resolution|null }
  const [competitionFederation, setCompetitionFederation] = useState(null); // federation|null
  const [resolveError, setResolveError] = useState(null);

  /* Recorte de la foto de perfil (solo PLAYER_CV). `cropTarget` es la imagen
     que se está recortando; `profileImageCrop` guarda el JPEG resultante. */
  const [cropTarget, setCropTarget] = useState(null); // { url, key }
  const [profileImageCrop, setProfileImageCrop] = useState(null); // { key, dataUrl }

  const imageUrls = extracted?.imageUrls ?? [];

  /* Las URLs presigned de las imágenes caducan (~1 h). Al abrir el recorte
     refrescamos el documento para usar una URL vigente; si falla, seguimos con
     la que teníamos. Así el canvas nunca intenta cargar un enlace expirado. */
  const handleCropProfile = useCallback(
    async (url, key) => {
      let freshUrl = url;
      try {
        const fresh = await fetchDocument(document.id);
        const raw = fresh?.extractedData;
        const data = typeof raw === "string" ? JSON.parse(raw) : raw;
        const idx = Array.isArray(data?.imageKeys) ? data.imageKeys.indexOf(key) : -1;
        if (idx >= 0 && Array.isArray(data?.imageUrls) && data.imageUrls[idx]) {
          freshUrl = data.imageUrls[idx];
        }
      } catch {
        /* se usa la URL original */
      }
      setCropTarget({ url: freshUrl, key });
    },
    [document.id],
  );

  /* Referencias a resolver (dinámicas para SQUAD_LIST de 1 o 2 equipos y
     ACADEMY). Depende solo de los campos fuente: seleccionar una entidad en
     los desplegables no debe reconstruir los objetos de referencia. */
  const referenceSource = JSON.stringify({
    countryCode: formData?.countryCode ?? null,
    countryName: formData?.countryName ?? null,
    seniorTeam: formData?.seniorTeam ?? null,
    currentClub: formData?.currentClub ?? null,
    homeTeam: formData?.homeTeam ?? null,
    awayTeam: formData?.awayTeam ?? null,
    teamName: formData?.teamName ?? null,
    referee: formData?.referee ?? null,
    venue: formData?.venue ?? null,
  });
  const references = useMemo(
    () => resolveReferences(document.documentType, formData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [document.documentType, referenceSource],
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

  /* Equipos únicos de los partidos (solo REFEREE_APPOINTMENT) para el teamMap. */
  const appointmentTeamNames = useMemo(
    () => (document.documentType === "REFEREE_APPOINTMENT" ? collectAppointmentTeamNames(formData) : []),
    [document.documentType, formData],
  );

  /* Árbitros únicos (APPOINTMENT: oficiales; EVALUATION: officials) para el refereeMap. */
  const refereeNames = useMemo(() => {
    if (document.documentType === "REFEREE_APPOINTMENT") return collectAppointmentRefereeNames(formData);
    if (document.documentType === "REFEREE_EVALUATION") return collectEvaluationOfficialNames(formData);
    return [];
  }, [document.documentType, formData]);

  /* Países únicos (solo REFEREE_LIST) para resolver su federación una vez. */
  const refereeCountries = useMemo(
    () => (document.documentType === "REFEREE_LIST" ? collectRefereeCountries(formData) : []),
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

  const handleRefereeResolve = (key, resolution) => {
    setRefereeResolved((prev) => ({ ...prev, [key]: resolution }));
  };

  const handleAppointmentTeamResolve = (key, resolution) => {
    setAppointmentTeamResolved((prev) => ({ ...prev, [key]: resolution }));
  };

  const handleCountryFederationResolve = (key, resolution) => {
    setCountryFederation((prev) => ({ ...prev, [key]: resolution }));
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

  /* Informativos (no bloquean): equipos y árbitros sin resolver. */
  const isReuseReady = (r) => r?.action === "reuse" && !!r.id;
  /* Un equipo está listo si es reuse con id o create con federación elegida. */
  const isTeamResolutionReady = (r) => {
    if (!r) return false;
    if (r.action === "reuse") return !!r.id;
    if (r.action === "create") return !!r.fields?.federation?.id;
    return false;
  };
  const missingAppointmentTeams = appointmentTeamNames.filter(
    (tn) => !isTeamResolutionReady(appointmentTeamResolved[tn.name.toLowerCase()]),
  );
  const missingRefereeNames = refereeNames.filter(
    (rn) => !isReuseReady(refereeResolved[rn.name.toLowerCase()]),
  );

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
      const countryCode = String(r.fields?.federation?.country?.isoCode ?? "")
        .trim()
        .toUpperCase();
      const created = await createTeam({
        name: r.name ?? name,
        federationId,
        isNationalTeam,
        ...( /^[A-Z]{2}$/.test(countryCode) ? { countryCode } : {} ),
      });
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
      } else if (ref.kind === "federation" && r.action === "reuse" && r.id) {
        out.federationId = r.id;
        const iso = String(r.item?.country?.isoCode ?? "").trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(iso)) out.federationCountryCode = iso;
      } else if (ref.kind === "federation" && r.action === "create") {
        // Federation creation is intentionally disabled in review; ignore it.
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

    /* teamMap: equipos de los partidos designados (REFEREE_APPOINTMENT).
       Sin teamMap el backend omite el partido (team_id es FK). Admite reuse
       y creación (con federación), igual que el teamMap de MATCH_SHEET. */
    if (appointmentTeamNames.length > 0) {
      const teamMap = {};
      for (const { name } of appointmentTeamNames) {
        const id = await materializeTeam(appointmentTeamResolved[name.toLowerCase()], name);
        if (id) teamMap[name] = id;
      }
      if (Object.keys(teamMap).length > 0) {
        out.teamMap = JSON.stringify(teamMap);
      }
    }

    /* refereeMap: nombre → UUID (APPOINTMENT y EVALUATION, reuse-only). */
    if (refereeNames.length > 0) {
      const refereeMap = {};
      for (const { name } of refereeNames) {
        const r = refereeResolved[name.toLowerCase()];
        if (r?.action === "reuse" && r.id) refereeMap[name] = r.id;
      }
      if (Object.keys(refereeMap).length > 0) {
        out.refereeMap = JSON.stringify(refereeMap);
      }
    }

    /* REFEREE_EVALUATION: matchId / evaluatorId opcionales (UUIDs manuales). */
    if (document.documentType === "REFEREE_EVALUATION") {
      if (formData.matchId) out.matchId = formData.matchId;
      if (formData.evaluatorId) out.evaluatorId = formData.evaluatorId;
    }

    /* Ámbito nacional explícito de la competición (actas y designaciones). */
    if (["MATCH_SHEET", "REFEREE_APPOINTMENT"].includes(document.documentType)) {
      Object.assign(out, competitionScopeReferences(competitionFederation));
    }

    return out;
  };

  const handleApprove = async () => {
    setResolveError(null);
    if (!canApprove) return;
    try {
      const resolvedReferences = await buildResolvedReferences();
      const correctedData = denormalizeExtracted(formData, document.documentType);

      /* REFEREE_LIST: el backend lee federationId de CADA fila; lo inyectamos
         desde el país resuelto (una federación por país). */
      if (document.documentType === "REFEREE_LIST") {
        correctedData.referees = (correctedData.referees ?? []).map((r) => {
          const fed = countryFederation[(r.country ?? "").toLowerCase()];
          return fed?.id ? { ...r, federationId: fed.id } : r;
        });
      }

      /* REFEREE_EVALUATION: matchId/evaluatorId viajan en resolvedReferences. */
      if (document.documentType === "REFEREE_EVALUATION") {
        delete correctedData.matchId;
        delete correctedData.evaluatorId;
      }

      /* Default: si no se eligió foto de perfil y hay imágenes, usar la primera. */
      if (
        document.documentType === "PLAYER_CV" &&
        !correctedData.profileImageKey &&
        Array.isArray(correctedData.imageKeys) &&
        correctedData.imageKeys.length > 0
      ) {
        correctedData.profileImageKey = correctedData.imageKeys[0];
      }

      /* PLAYER_CV: si el admin recortó la foto, enviamos el JPEG resultante en
         correctedData. El backend lo sube a players/<id>/avatar en lugar de
         copiar la imagen original del documento. */
      if (document.documentType === "PLAYER_CV" && profileImageCrop?.dataUrl) {
        correctedData.profileImageCrop = profileImageCrop.dataUrl;
        correctedData.profileImageKey = profileImageCrop.key;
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
        return (
          <PlayerCvReview
            data={formData}
            onChange={setFormData}
            imageUrls={imageUrls}
            onCropProfile={handleCropProfile}
            croppedProfile={profileImageCrop}
            onResetCrop={() => {
              setProfileImageCrop(null);
              setCropTarget(null);
            }}
          />
        );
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
      case "REFEREE_APPOINTMENT":
        return <RefereeAppointmentReview data={formData} onChange={setFormData} />;
      case "REFEREE_LIST":
        return <RefereeListReview data={formData} onChange={setFormData} />;
      case "REFEREE_EVALUATION":
        return <RefereeEvaluationReview data={formData} onChange={setFormData} />;
      case "ACADEMY":
        return <AcademyReview data={formData} onChange={setFormData} />;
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
    <Card
      style={{
        maxHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <CardHead
        title={t("ingest.review", "Review Document")}
        right={<Badge variant="gold">{document.documentType}</Badge>}
        style={{ flexShrink: 0 }}
      />
      <CardBody style={{ overflowY: "auto", minHeight: 0, flex: 1 }}>
        {/* Type override: re-run the LLM with the prompt of the chosen type */}
        <div
          className="mb-4 pb-4 border-b flex flex-wrap items-center gap-2"
          style={{ borderColor: "var(--border)" }}
        >
          <span className="text-xs font-semibold" style={{ color: "var(--text2)" }}>
            {t("ingest.documentType", "Document type")}
          </span>
          <select
            className="dash-input text-xs"
            style={{ width: "auto" }}
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            disabled={reclassify.isPending}
            aria-label={t("ingest.reviewType", "Document type for review")}
          >
            {DOCUMENT_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          {selectedType !== document.documentType && (
            <button
              type="button"
              className="dash-btn dash-btn-g text-xs"
              onClick={handleReclassify}
              disabled={reclassify.isPending}
              title={t("ingest.reclassifyHint", "Re-extract with this type's prompt")}
            >
              {reclassify.isPending
                ? t("ingest.reclassifying", "Re-extracting…")
                : t("ingest.reclassify", "Apply type & re-extract")}
            </button>
          )}
        </div>

        {/* Original document + raw OCR text (debugging / verification) */}
        <div className="mb-4 pb-4 border-b flex flex-wrap items-center gap-3" style={{ borderColor: "var(--border)" }}>
          {document.originalUrl ? (
            <a
              href={document.originalUrl}
              target="_blank"
              rel="noreferrer"
              className="dash-btn dash-btn-o text-xs"
            >
              {t("ingest.viewOriginal", "View original document")}
            </a>
          ) : (
            <span className="text-xs" style={{ color: "var(--text3)" }}>
              {t("ingest.originalUnavailable", "Original document unavailable")}
            </span>
          )}
          {document.ocrRawText && (
            <button
              type="button"
              className="dash-btn dash-btn-o text-xs"
              onClick={() => setShowRawText((v) => !v)}
            >
              {showRawText
                ? t("ingest.hideOcrText", "Hide OCR text")
                : t("ingest.showOcrText", "Show OCR text")}
            </button>
          )}
          <span className="text-xs" style={{ color: "var(--text3)" }}>
            {document.originalFilename}
          </span>
        </div>
        {showRawText && document.ocrRawText && (
          <pre
            className="mb-4 p-3 rounded text-xs overflow-auto whitespace-pre-wrap"
            style={{ background: "var(--card2)", color: "var(--text2)", maxHeight: 260 }}
          >
            {document.ocrRawText}
          </pre>
        )}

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

        {/* Competition scope — actas y designaciones (opcional, explícito) */}
        {["MATCH_SHEET", "REFEREE_APPOINTMENT"].includes(document.documentType) && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.competitionScope", "Competition Scope")}
              </h4>
              <Badge variant="dim">optional</Badge>
            </div>
            <CompetitionScopeResolver
              value={competitionFederation}
              onResolved={setCompetitionFederation}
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

        {/* Team map — equipos de las designaciones (REFEREE_APPOINTMENT) */}
        {appointmentTeamNames.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.appointmentTeams", "Teams in Appointments")}
              </h4>
              {missingAppointmentTeams.length > 0 ? (
                <Badge variant="gold">{missingAppointmentTeams.length} pending</Badge>
              ) : (
                <Badge variant="green">All resolved</Badge>
              )}
            </div>
            <AppointmentTeamResolver
              teamNames={appointmentTeamNames}
              teamResolved={appointmentTeamResolved}
              onResolve={handleAppointmentTeamResolve}
            />
          </div>
        )}

        {/* Referee map — árbitros de designaciones/evaluaciones */}
        {refereeNames.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.refereeMap", "Referees in Document")}
              </h4>
              {missingRefereeNames.length > 0 ? (
                <Badge variant="gold">{missingRefereeNames.length} pending</Badge>
              ) : (
                <Badge variant="green">All resolved</Badge>
              )}
            </div>
            <RefereeMapResolver
              refereeNames={refereeNames}
              refereeResolved={refereeResolved}
              onResolve={handleRefereeResolve}
              required={document.documentType === "REFEREE_EVALUATION"}
            />
          </div>
        )}

        {/* Country → federation — REFEREE_LIST */}
        {refereeCountries.length > 0 && (
          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
                {t("ingest.countryFederation", "Federations by Country")}
              </h4>
              <Badge variant="dim">optional</Badge>
            </div>
            <CountryFederationResolver
              countries={refereeCountries}
              resolved={countryFederation}
              onResolve={handleCountryFederationResolve}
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

        {/* Recorte de la foto de perfil (PLAYER_CV) */}
        {cropTarget && (
          <ProfilePhotoCropper
            imageUrl={cropTarget.url}
            imageKey={cropTarget.key}
            onCancel={() => setCropTarget(null)}
            onApply={({ key, dataUrl }) => {
              setProfileImageCrop({ key, dataUrl });
              setFormData((prev) => ({ ...prev, profileImageKey: key }));
              setCropTarget(null);
            }}
          />
        )}
      </CardBody>
    </Card>
  );
};

ReviewPanel.propTypes = {
  document: PropTypes.shape({
    id: PropTypes.string.isRequired,
    documentType: PropTypes.string.isRequired,
    originalFilename: PropTypes.string,
    originalUrl: PropTypes.string,
    extractedData: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    ocrRawText: PropTypes.string,
  }).isRequired,
  onComplete: PropTypes.func,
};

export default ReviewPanel;
