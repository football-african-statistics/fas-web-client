import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { subscribeLiveFeed } from "../services/liveFeed";

/**
 * FAS-025 — Notificaciones en tiempo real de eventos relevantes (goles,
 * resultados, transferencias). El usuario elige qué tipos recibir. Los eventos
 * llegan del flujo mock (liveFeed). Muestra un contador de no leídos y un panel
 * con los eventos recientes y las preferencias de suscripción.
 */
const TYPES = [
  { key: "goal", label: "Goals" },
  { key: "result", label: "Results" },
  { key: "transfer", label: "Transfers" },
];

const NotificationBell = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [unread, setUnread] = useState(0);
  const [enabled, setEnabled] = useState({ goal: true, result: true, transfer: true });

  // Refs para leer el estado actual dentro de la suscripción estable.
  const enabledRef = useRef(enabled);
  const openRef = useRef(open);
  useEffect(() => { enabledRef.current = enabled; }, [enabled]);
  useEffect(() => { openRef.current = open; }, [open]);

  useEffect(() => {
    const unsubscribe = subscribeLiveFeed((ev) => {
      if (!enabledRef.current[ev.type]) return;
      setEvents((cur) => [ev, ...cur].slice(0, 20));
      if (!openRef.current) setUnread((u) => u + 1);
    });
    return unsubscribe;
  }, []);

  const toggleOpen = () => {
    setOpen((o) => {
      if (!o) setUnread(0);
      return !o;
    });
  };

  const toggleType = (key) => setEnabled((e) => ({ ...e, [key]: !e[key] }));

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={t("realtime.notifications", "Notifications")}
        style={{ position: "relative", background: "transparent", border: "none", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 4, color: "inherit" }}
      >
        🔔
        {unread > 0 && (
          <span style={{ position: "absolute", top: -2, right: -2, minWidth: 16, height: 16, padding: "0 4px", borderRadius: 8, background: "var(--red)", color: "#fff", fontSize: "var(--fs-xs)", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 300, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 12px 32px rgba(0,0,0,.4)", zIndex: 50, overflow: "hidden" }}>
          <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <strong style={{ fontSize: 13 }}>{t("realtime.notifications", "Notifications")}</strong>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: "var(--green)" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} /> LIVE
            </span>
          </div>

          <div style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, flexWrap: "wrap" }}>
            {TYPES.map((ty) => (
              <label key={ty.key} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--fs-sm)", color: "var(--text2)", cursor: "pointer" }}>
                <input type="checkbox" checked={enabled[ty.key]} onChange={() => toggleType(ty.key)} />
                {ty.label}
              </label>
            ))}
          </div>

          <div style={{ maxHeight: 280, overflowY: "auto" }}>
            {events.length === 0 ? (
              <div style={{ padding: "18px 14px", fontSize: 12, color: "var(--text3)", textAlign: "center" }}>
                Waiting for live events…
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} style={{ padding: "9px 14px", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                  <div>{ev.text}</div>
                  <div className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", marginTop: 2 }}>{new Date(ev.at).toLocaleTimeString()}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
