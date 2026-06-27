import Layout from "./Layout";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "../../app/store/store";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Organisms/Layout",
  component: Layout,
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
      <Provider store={store}>
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      </Provider>
    ),
  ],
};

export default meta;

export const WithContent = {
  args: {
    children: (
      <div className="flex items-center justify-center flex-1 text-white/30 text-sm font-bold tracking-widest">
        PAGE CONTENT AREA
      </div>
    ),
  },
};

export const Minimal = {
  args: {
    children: (
      <div style={{
        background: "rgba(0,212,106,0.05)",
        border: "1px dashed rgba(0,212,106,0.15)",
        margin: "24px",
        borderRadius: "12px",
        padding: "24px",
        color: "rgba(0,212,106,0.5)",
        fontSize: "12px",
        fontWeight: "700",
        textAlign: "center",
        letterSpacing: "2px",
      }}>
        CHILDREN SLOT
      </div>
    ),
  },
};
