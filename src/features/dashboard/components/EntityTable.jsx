import PropTypes from "prop-types";
import DashAction from "./DashAction";

/**
 * Generic table for listing platform records inside a dashboard.
 *
 *   columns: [{ key, label, render?(row) }]
 *   rows:    array of records (must have a stable `id`)
 *   onDelete + deletePermission: adds a permission-gated "Remove" button column
 */
const EntityTable = ({ columns, rows, onDelete, deletePermission, empty = "No records yet." }) => {
  if (!rows.length) return <div className="dash-empty">{empty}</div>;

  return (
    <table>
      <thead>
        <tr>
          {columns.map((c) => <th key={c.key} className={c.align === "right" ? "r" : c.align === "center" ? "c" : undefined}>{c.label}</th>)}
          {onDelete && <th className="r">Actions</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            {columns.map((c) => (
              <td key={c.key} className={c.align === "right" ? "r" : c.align === "center" ? "c" : undefined}>
                {c.render ? c.render(row) : row[c.key]}
              </td>
            ))}
            {onDelete && (
              <td className="r">
                <DashAction permission={deletePermission} variant="r" onClick={() => onDelete(row)}>Remove</DashAction>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

EntityTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.node.isRequired,
      render: PropTypes.func,
      align: PropTypes.oneOf(["left", "right", "center"]),
    }),
  ).isRequired,
  rows: PropTypes.array.isRequired,
  onDelete: PropTypes.func,
  deletePermission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  empty: PropTypes.string,
};

export default EntityTable;
