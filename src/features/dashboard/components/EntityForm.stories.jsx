import { fn } from "storybook/test";
import EntityForm from "./EntityForm";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/EntityForm",
  component: EntityForm,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <div className="fas" style={{ width: 420 }}><Story /></div>],
  args: { onSubmit: fn() },
};

export default meta;

export const Country = {
  args: {
    submitLabel: "Add country",
    fields: [
      { name: "name", label: "Country", required: true, placeholder: "e.g. Morocco" },
      { name: "code", label: "Code", placeholder: "MA" },
      { name: "confederation", label: "Confederation", placeholder: "CAF" },
    ],
  },
};

export const League = {
  args: {
    submitLabel: "Add league",
    fields: [
      { name: "name", label: "League", required: true },
      { name: "countryId", label: "Country", type: "select", required: true, options: [{ value: "eg", label: "Egypt" }, { value: "sn", label: "Senegal" }] },
      { name: "division", label: "Division", type: "number", placeholder: "1" },
    ],
  },
};

export const Player = {
  args: {
    submitLabel: "Add player",
    fields: [
      { name: "name", label: "Player name", required: true },
      { name: "position", label: "Position", placeholder: "FW / MF / DF / GK" },
      { name: "number", label: "Shirt number", type: "number" },
      { name: "accountEmail", label: "Link to account (email)", type: "email", placeholder: "optional" },
    ],
  },
};
