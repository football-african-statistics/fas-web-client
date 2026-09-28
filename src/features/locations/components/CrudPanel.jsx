import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { Card, CardBody } from "../../../components/atoms/Card";

const emptyValues = (fields) => Object.fromEntries(fields.map((f) => [f.name, ""]));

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
  const [actionError, setActionError] = useState(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: emptyValues(fields),
  });

  // Sincroniza el formulario con la fila en edición (o lo vacía al crear).
  useEffect(() => {
    reset(editing ? toFormValues(editing) : emptyValues(fields));
  }, [editing, reset, fields, toFormValues]);

  const submit = async (values) => {
    setActionError(null);
    const clean = cleanValues(values, fields);
    try {
      if (editing) await onUpdate(editing.id, clean);
      else await onCreate(clean);
      setEditing(null);
      reset(emptyValues(fields));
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
      if (editing?.id === row.id) setEditing(null);
    } catch (e) {
      setActionError(e.message);
    }
  };

  const alignClass = (a) => (a === "right" ? "r" : a === "center" ? "c" : undefined);

  return (
    <DashSection id={id} title={title} icon={icon} actions={headerActions}>
      {toolbar}
      <Card><CardBody>
        <form onSubmit={handleSubmit(submit)} className="dash-form" noValidate>
          {fields.map((f) => {
            const rules = {
              required: f.required ? `${f.label} is required` : false,
              valueAsNumber: f.type === "number",
            };
            return (
              <DashField key={f.name} label={f.label} error={errors[f.name]?.message}>
                {f.type === "select" ? (
                  <select className="dash-select" {...register(f.name, rules)}>
                    <option value="" disabled>{f.placeholder || `Select ${f.label}`}</option>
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
                ) : (
                  <input
                    type={f.type || "text"}
                    className="dash-input"
                    placeholder={f.placeholder}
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
            {editing && (
              <button type="button" className="dash-btn dash-btn-o" onClick={() => setEditing(null)} disabled={busy}>
                Cancel
              </button>
            )}
          </div>
        </form>
        {actionError && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
            {actionError}
          </div>
        )}
      </CardBody></Card>

      <Card style={{ overflowX: "auto" }}>
        {loading ? (
          <div className="dash-empty">Loading…</div>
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
                        <DashAction permission={permission} variant="o" onClick={() => setEditing(row)}>Edit</DashAction>
                      )}
                      {onDelete && (
                        <DashAction permission={permission} variant="r" onClick={() => handleDelete(row)}>Remove</DashAction>
                      )}
                    </span>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {hasPagination && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, padding: "10px 12px", fontSize: 12, color: "var(--text2)" }}>
            <button type="button" className="dash-btn dash-btn-o" onClick={() => onPageChange(page - 1)} disabled={page <= 1 || busy}>
              ‹ Prev
            </button>
            <span className="mn">{page} / {totalPages}</span>
            <button type="button" className="dash-btn dash-btn-o" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages || busy}>
              Next ›
            </button>
          </div>
        )}
      </Card>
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
