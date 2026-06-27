import { fn } from "storybook/test";
import EntityTable from "./EntityTable";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/EntityTable",
  component: EntityTable,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;

const columns = [
  { key: "name", label: "Player" },
  { key: "position", label: "Pos", align: "center" },
  { key: "number", label: "#", align: "right" },
];
const rows = [
  { id: "1", name: "Sadio Mané", position: "FW", number: 10 },
  { id: "2", name: "Mohamed Sherif", position: "FW", number: 9 },
];

export const ReadOnly = {
  decorators: [(Story) => <div className="fas" style={{ width: 480 }}><Story /></div>],
  args: { columns, rows },
};

export const WithDelete = {
  decorators: [withRole(ROLES.CLUB)],
  args: { columns, rows, onDelete: fn(), deletePermission: "roster:manage" },
};

export const Empty = {
  decorators: [(Story) => <div className="fas" style={{ width: 480 }}><Story /></div>],
  args: { columns, rows: [], empty: "No players yet — add one above." },
};
