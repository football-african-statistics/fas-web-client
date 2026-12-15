import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Controller, useForm } from "react-hook-form";
import { displayToIsoDate, isoToDisplayDate, maskDate } from "./dateField";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import StatusMessage from "../../../components/molecules/StatusMessage";
import Pagination from "../../../components/molecules/Pagination";
import { Card, CardBody } from "../../../components/atoms/Card";

const emptyValues = (fields) => Object.fromEntries(fields.map((f) => [f.name, ""]));

/** Campo de fecha con formato fijo DD/MM/YYYY, sin depender del locale del navegador. */
const DateInput = ({ value, onChange, onBlur, name, inputRef }) => {
  // null = mostrar el valor del formulario; mientras se escribe se usa el texto.
  const [text, setText] = useState(null);
  return (
    <input
      ref={inputRef}
      name={name}
      className="dash-input"
      inputMode="numeric"
      autoComplete="off"
      placeholder="DD/MM/YYYY"
      aria-label="Date (DD/MM/YYYY)"
      value={text ?? isoToDisplayDate(value)}
      onChange={(event) => {
        const next = maskDate(event.target.value);
        setText(next);
        onChange(displayToIsoDate(next));
      }}
      onBlur={() => { setText(null); onBlur(); }}
    />
  );
};

/** Limpia los valores del formulario: recorta strings, convierte números y omite vacíos opcionales. */
const cleanValues = (values, fields) => {
  const out = {};
  fields.forEach((f) => {
    let v = values[f.name];
    if (f.type === "number") {
      if (v === "" || v === null || v === undefined || Number.isNaN(v)) return;
      out[f.name] = Number(v);
    } else if (f.type === "boolean") {
      if (v === "" || v === null || v === undefined) return;
      out[f.name] = v === true || v === "true";
    } else {
      v = typeof v === "string" ? v.trim() : v;
      if (v === "" || v === null || v === undefined) return;
      out[f.name] = v;
    }
  });
  return out;
};

/**
 * Sección CRUD genérica del panel admin, cableada a la API real vía hooks de
 * react-query. Renderiza un formulario de alta/edición (config-driven, estilo
 * EntityForm) y una tabla con acciones de editar/eliminar. Maneja los estados
 * de carga, error y vacío de la lista, y muestra los errores de mutación
 * (p. ej. "Unauthorized" cuando no hay token SUPER_ADMIN).
 *
 *   fields:  [{ name, label, type?, options?, required?, placeholder? }]
 *   columns: [{ key, label, render?(row), align? }]
 *   onCreate(values) / onUpdate(id, values) / onDelete(id) → Promesas.
 *   onDelete es opcional: sin él no se muestra "Remove" (entidades sin delete).
 *   toolbar: nodo opcional sobre el formulario (p. ej. selector de partido).
 */
const CrudPanel = ({
  id,
  title,
  icon,
  fields,
  columns,
  rows,
  loading,
  loadError,
  onCreate,
  onUpdate,
  onDelete,
  toFormValues,
  busy = false,
  permission,
  createPermission,
  editPermission,
  deletePermission,
  createLabel = "Add",
  empty = "No records yet.",
  editable = true,
  page,
  totalPages,
  onPageChange,
  toolbar,
  headerActions,
}) => {
  const hasPagination = Boolean(onPageChange) && totalPages > 1;
  const [editing, setEditing] = useState(null); // fila en edición o null (alta)
  const [mode, setMode] = useState("list"); // "list" | "form"
  const [actionError, setActionError] = useState(null);
  const { control, register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: emptyValues(fields),
  });

  // Sincroniza el formulario con la fila en edición (o lo vacía al crear).
  useEffect(() => {
    reset(editing ? toFormValues(editing) : emptyValues(fields));
  }, [editing, reset, fields, toFormValues]);

  /** Abre el formulario en blanco (alta). */
  const openCreate = () => {
    setActionError(null);
    setEditing(null);
    setMode("form");
  };

  /** Abre el formulario con una fila (edición). */
  const openEdit = (row) => {
    setActionError(null);
    setEditing(row);
    setMode("form");
  };

  /** Vuelve a la lista y descarta el formulario. */
  const backToList = () => {
    setEditing(null);
    setActionError(null);
    reset(emptyValues(fields));
    setMode("list");
  };

  const submit = async (values) => {
    setActionError(null);
    const clean = cleanValues(values, fields);
    try {
      if (editing) await onUpdate(editing.id, clean);
      else await onCreate(clean);
      backToList();
    } catch (e) {
      setActionError(e.message);
    }
  };

  const handleDelete = async (row) => {
    setActionError(null);
    const label = row.name ?? "this record";
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    try {
      await onDelete(row.id);
    } catch (e) {
      setActionError(e.message);
    }
  };

  const alignClass = (a) => (a === "right" ? "r" : a === "center" ? "c" : undefined);

  // Cabecera: en lista, botón "Añadir"; en formulario, botón "Volver".
  // Se respetan los headerActions propios de cada panel (p. ej. selectores).
  const sectionActions = (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      {headerActions}
      {mode === "list" ? (
        <DashAction permission={createPermission ?? permission} variant="g" onClick={openCreate}>
          {createLabel}
        </DashAction>
      ) : (
        <button type="button" className="dash-btn dash-btn-o" onClick={backToList} disabled={busy}>
          ← Back
        </button>
      )}
    </div>
  );

  return (
    <DashSection id={id} title={title} icon={icon} actions={sectionActions}>
      {toolbar}

      {mode === "form" ? (
        <Card><CardBody>
          <form onSubmit={handleSubmit(submit)} className="dash-form" noValidate>
            {fields.map((f) => {
              const rules = {
                required: f.required ? `${f.label} is required` : false,
                valueAsNumber: f.type === "number",
              };
              return (
                <DashField key={f.name} label={f.label} error={errors[f.name]?.message}>
                  {f.type === "date" ? (
                    <Controller
                      control={control}
                      name={f.name}
                      rules={rules}
                      render={({ field }) => (
                        <DateInput
                          name={field.name}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          inputRef={field.ref}
                        />
                      )}
                    />
                  ) : f.type === "select" ? (
                    <select className="dash-select" {...register(f.name, rules)}>
                      <option value="" disabled={Boolean(f.required)}>{f.placeholder || `Select ${f.label}`}</option>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : f.type === "boolean" ? (
                    <select className="dash-select" {...register(f.name, rules)}>
                      <option value="" disabled>{f.placeholder || `Select ${f.label}`}</option>
                      <option value="true">{f.trueLabel || "Yes"}</option>
                      <option value="false">{f.falseLabel || "No"}</option>
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      className="dash-input"
                      rows={f.rows ?? 8}
                      placeholder={f.placeholder}
                      style={{ resize: "vertical", fontFamily: "inherit" }}
                      {...register(f.name, rules)}
                    />
                  ) : (
                    <input
                      type={f.type || "text"}
                      className="dash-input"
                      placeholder={f.placeholder}
                      lang={f.type === "date" ? "en-GB" : undefined}
                      {...register(f.name, rules)}
                    />
                  )}
                </DashField>
              );
            })}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit" className="dash-btn dash-btn-g" disabled={busy}>
                {editing ? "Save changes" : createLabel}
              </button>
              <button type="button" className="dash-btn dash-btn-o" onClick={backToList} disabled={busy}>
                Cancel
              </button>
            </div>
          </form>
          {actionError && (
            <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
              {actionError}
            </div>
          )}
        </CardBody></Card>
      ) : (
        <>
          {actionError && (
            <div role="alert" style={{ marginBottom: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
              {actionError}
            </div>
          )}
          <Card style={{ overflowX: "auto" }}>
            {loading ? (
              <StatusMessage kind="loading" />
            ) : loadError ? (
              <div className="dash-empty" style={{ color: "var(--red)" }}>{loadError}</div>
            ) : rows.length === 0 ? (
              <div className="dash-empty">{empty}</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    {columns.map((c) => <th key={c.key} className={alignClass(c.align)}>{c.label}</th>)}
                    {(editable || onDelete) && <th className="r">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      {columns.map((c) => (
                        <td key={c.key} className={alignClass(c.align)}>
                          {c.render ? c.render(row) : row[c.key]}
                        </td>
                      ))}
                      {(editable || onDelete) && <td className="r">
                        <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}>
                          {editable && (
                            <DashAction permission={editPermission ?? permission} variant="o" onClick={() => openEdit(row)}>Edit</DashAction>
                          )}
                          {onDelete && (
                            <DashAction permission={deletePermission ?? permission} variant="r" onClick={() => handleDelete(row)}>Remove</DashAction>
                          )}
                        </span>
                      </td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          {hasPagination && (
            <div
              className="table-controls table-controls-bottom"
              style={{
                justifyContent: "flex-end",
                fontSize: 12,
                color: "var(--text2)",
              }}
            >
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={onPageChange}
                disabled={busy}
                previousLabel="Prev"
                nextLabel="Next"
              />
              <span className="mn">
                {page} / {totalPages}
              </span>
            </div>
          )}
        </>
      )}
    </DashSection>
  );
};

CrudPanel.propTypes = {
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  fields: PropTypes.array.isRequired,
  columns: PropTypes.array.isRequired,
  rows: PropTypes.array.isRequired,
  loading: PropTypes.bool,
  loadError: PropTypes.string,
  onCreate: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onDelete: PropTypes.func,
  toFormValues: PropTypes.func.isRequired,
  busy: PropTypes.bool,
  permission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  createPermission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  editPermission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  deletePermission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  createLabel: PropTypes.string,
  empty: PropTypes.string,
  editable: PropTypes.bool,
  page: PropTypes.number,
  totalPages: PropTypes.number,
  onPageChange: PropTypes.func,
  toolbar: PropTypes.node,
  headerActions: PropTypes.node,
};

export default CrudPanel;
