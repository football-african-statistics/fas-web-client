import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./locales/en";
import es from "./locales/es";
import fr from "./locales/fr";
import pt from "./locales/pt";
import ar from "./locales/ar";

/** Languages offered in the switcher. `dir` drives document direction. */
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "es", label: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fr", label: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "pt", label: "Português", flag: "🇵🇹", dir: "ltr" },
  { code: "ar", label: "العربية", flag: "🇸🇦", dir: "rtl" },
];

export const DEFAULT_LANGUAGE = "en";

export const dirForLanguage = (code) =>
  SUPPORTED_LANGUAGES.find((l) => l.code === code)?.dir || "ltr";

/** Reflect the active language on <html> (lang + dir) for a11y and RTL. */
export const applyDocumentLanguage = (code) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = code;
  document.documentElement.dir = dirForLanguage(code);
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      es: { translation: es },
      fr: { translation: fr },
      pt: { translation: pt },
      ar: { translation: ar },
    },
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
    // Map region locales to a base language: "fr-FR" → "fr", "pt-BR" → "pt".
    load: "languageOnly",
    nonExplicitSupportedLngs: true,
    detection: {
      // Saved choice wins, then the visitor's browser/region, then <html lang>.
      order: ["localStorage", "navigator", "htmlTag"],
      lookupLocalStorage: "fas.lang",
      caches: ["localStorage"],
    },
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

// Keep <html> in sync (initial + on every change).
applyDocumentLanguage(i18n.resolvedLanguage || DEFAULT_LANGUAGE);
i18n.on("languageChanged", applyDocumentLanguage);

export default i18n;
