import Footer from "./Footer";
import { MemoryRouter } from "react-router-dom";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Molecules/Footer",
  component: Footer,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: "#050B14" }],
    },
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};

export default meta;

export const Default = {};
