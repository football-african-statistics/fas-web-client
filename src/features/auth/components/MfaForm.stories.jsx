import { fn } from "storybook/test";
import MfaForm from "./MfaForm";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Auth/MfaForm",
  component: MfaForm,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 340 }}><Story /></div>],
  args: { onSubmit: fn(), onCancel: fn(), onChange: fn(), email: "rohan@fas.africa" },
};

export default meta;

export const Default = {};
export const Loading = { args: { loading: true } };
export const WithError = { args: { error: "Invalid code provided, please request a code again." } };
