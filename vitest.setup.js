// Global setup for the jsdom "unit" test project.
// Adds jest-dom matchers (toBeInTheDocument, toHaveClass, ...) and
// auto-unmounts components between tests to keep them isolated.
import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup, configure } from "@testing-library/react";
import i18n from "./src/i18n/config";

// Con toda la suite en paralelo, las queries mockeadas de react-query pueden
// tardar más de 1 s (el valor por defecto de findBy/waitFor) y dar falsos fallos.
configure({ asyncUtilTimeout: 3000 });

// Force English in tests so assertions match the canonical strings regardless
// of the host machine's locale.
i18n.changeLanguage("en");

afterEach(() => {
  cleanup();
});

// jsdom does not implement ResizeObserver, which some components (e.g. the
// responsive globe container) rely on. Provide a no-op stub.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom does not implement matchMedia either.
if (typeof globalThis.matchMedia === "undefined") {
  globalThis.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

// jsdom no implementa window.scrollTo (lo usa ScrollToTop al cambiar de página).
if (typeof window !== "undefined") window.scrollTo = vi.fn();
