import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";

/**
 * "Compartir" la página actual: en el móvil abre el menú de compartir del sistema
 * (WhatsApp, correo…); en el ordenador copia el enlace. El enlace lleva toda la
 * selección (p. ej. los dos jugadores de una comparativa), así que quien lo abra,
 * también desde el móvil, ve exactamente lo mismo.
 */
const ShareButton = ({ title, text }) => {
  const { t } = useTranslation();
  const [done, setDone] = useState(null); // "copied" | "error"
  const share = async () => {
    const url = window.location.href;
    try {
      // Menú de compartir del sistema solo en pantallas táctiles (móvil, tableta);
      // en el ordenador es más útil copiar el enlace.
      const touch = window.matchMedia?.("(pointer: coarse)").matches;
      if (touch && navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone("copied");
    } catch (e) {
      if (e?.name !== "AbortError") setDone("error");
    }
  };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <button type="button" className="dash-btn dash-btn-g" onClick={share}><Icon name="📤" size={15} /> {t("share.button", "Share")}</button>
      {done && (
        <span role="status" style={{ fontSize: "var(--fs-sm)", color: done === "copied" ? "var(--green)" : "var(--text2)" }}>
          {done === "copied" ? t("share.copied", "Link copied: paste it in an email or a message.") : t("share.error", "Couldn't copy the link: copy it from the address bar.")}
        </span>
      )}
    </span>
  );
};

ShareButton.propTypes = { title: PropTypes.string.isRequired, text: PropTypes.string };

export default ShareButton;
