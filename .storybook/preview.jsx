import "../src/index.css";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "../src/app/store/store";
import "../src/i18n/config";

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: "todo",
    },
    backgrounds: {
      default: "dark",
      values: [
        { name: "dark", value: "#050B14" },
        { name: "card", value: "#0C1625" },
        { name: "light", value: "#f8fafc" },
      ],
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

export default preview;