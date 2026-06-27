import { fn } from "storybook/test";
import LoginForm from "./LoginForm";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Auth/LoginForm",
  component: LoginForm,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [(Story) => <div className="fas" style={{ width: 340 }}><Story /></div>],
  args: { onSubmit: fn(), onChange: fn() },
};

export default meta;

export const Default = {};
export const Loading = { args: { loading: true } };
export const WithError = { args: { error: "Invalid email or password." } };
export const Prefilled = { args: { prefill: { email: "player@fas.africa", password: "fas" } } };
