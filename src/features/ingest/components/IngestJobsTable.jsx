import { useSelector, useDispatch } from "react-redux";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { selectIngestJobs, removeIngestJob } from "../../../app/slices/dataSlice";

const STATUS_VARIANT = { imported: "green", failed: "red", processing: "gold" };

/** FAS-016 — Historial de trabajos de importación (Excel/OCR) con su estado. */
const IngestJobsTable = () => {
  const dispatch = useDispatch();
  const jobs = useSelector(selectIngestJobs);

  return (
    <Card style={{ overflowX: "auto" }}>
      <CardHead title="Import history" />
      <EntityTable
        rows={jobs}
        onDelete={(r) => dispatch(removeIngestJob(r.id))}
        deletePermission="platform:configure"
        empty="No import jobs yet."
        columns={[
          { key: "kind", label: "Type", align: "center", render: (r) => <Badge variant="blue">{r.kind}</Badge> },
          { key: "fileName", label: "File" },
          { key: "rows", label: "Rows", align: "center" },
          { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_VARIANT[r.status] || "dim"}>{r.status}</Badge> },
          { key: "editor", label: "Editor", render: (r) => <span className="mn">{r.editor}</span> },
        ]}
      />
    </Card>
  );
};

export default IngestJobsTable;
