import LoginPage from "./LoginPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Auth/LoginPage",
  component: LoginPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};
export default meta;

/** Signed-out login screen (the page provides its own `.fas` wrapper). */
export const Default = {};
