/* eslint-disable react-refresh/only-export-components -- test helper module, not subject to Vite HMR */
/**
 * Shared test helpers.
 *
 * Most components in this app depend on the Redux store and/or react-router,
 * so `renderWithProviders` wraps them in a fresh store + MemoryRouter. Each
 * call builds an isolated store so tests never leak state into one another.
 */
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { makeStore } from "../app/store/makeStore";

export { makeStore };

/** Fresh react-query client per render, with retries off for deterministic tests. */
const makeTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

export function renderWithProviders(
  ui,
  {
    preloadedState,
    store = makeStore(preloadedState),
    queryClient = makeTestQueryClient(),
    route = "/",
    ...renderOptions
  } = {},
) {
  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  }

  return { store, queryClient, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
}

// Re-export everything from RTL so tests import from a single place...
export * from "@testing-library/react";
export { default as userEvent } from "@testing-library/user-event";

// ...but override `render` with the provider-wrapped version. Components in
// this app almost always need the Redux store and router, and wrapping the
// pure presentational ones (Button, Icon, ...) in providers is harmless.
export { renderWithProviders as render };

/**
 * Matcher del nombre en la cabecera de una ficha (.ch-name): la estrella de
 * Favoritos va pegada a la última palabra, así que el nombre queda en dos nodos.
 */
export const chName = (name) => (_, el) => !!el?.classList?.contains("ch-name") && (typeof name === "string" ? el.textContent.includes(name) : name.test(el.textContent));
