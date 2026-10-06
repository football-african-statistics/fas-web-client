import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import { Card } from "../../../components/atoms/Card";
import { useAuth } from "../../auth/hooks/useAuth";
import { threadsForUser, sendMessage } from "../../../app/slices/dataSlice";

/**
 * Bandeja de mensajería scoped al usuario autenticado. Lista sus hilos y permite
 * responder. Los hilos se crean desde los botones de contacto (ContactButton).
 * Mock (dataSlice.threads); en producción sería mensajería/subscription real.
 */
const MessagesPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const threads = useSelector((s) => threadsForUser(s, user?.email));
  const [activeId, setActiveId] = useState(null);
  const [text, setText] = useState("");

  const active = threads.find((th) => th.id === activeId) || threads[0] || null;
  const other = (th) => th.participants.find((p) => p !== user?.email) || "—";

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    dispatch(sendMessage({ threadId: active.id, from: user.email, text: text.trim() }));
    setText("");
  };

  return (
    <>
      <DashboardTopbar title={t("messaging.title", "Messages")} subtitle={user?.email} />
      {threads.length === 0 ? (
        <Card><div className="dash-empty" style={{ padding: 24 }}>No conversations yet. Use “Contact” on a profile to start one.</div></Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 14 }} className="msg-grid">
          {/* Lista de hilos */}
          <Card style={{ overflow: "hidden" }}>
            {threads.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setActiveId(th.id)}
                style={{
                  display: "block", width: "100%", textAlign: "left", padding: "12px 14px",
                  border: "none", borderBottom: "1px solid var(--border)", cursor: "pointer", color: "inherit",
                  background: active?.id === th.id ? "var(--card2)" : "transparent",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13 }}>{other(th)}</div>
                <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{th.subject}</div>
              </button>
            ))}
          </Card>

          {/* Conversación */}
          <Card style={{ display: "flex", flexDirection: "column", minHeight: 420 }}>
            {active && (
              <>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ fontWeight: 800 }}>{other(active)}</div>
                  <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{active.subject}</div>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
                  {active.messages.map((m, i) => {
                    const mine = m.from === user?.email;
                    return (
                      <div key={i} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "75%", background: mine ? "var(--green)" : "var(--card2)", color: mine ? "#04120a" : "var(--text)", padding: "8px 12px", borderRadius: 10, fontSize: 13 }}>
                        <div>{m.text}</div>
                        <div className="mn" style={{ fontSize: "var(--fs-2xs)", opacity: 0.7, marginTop: 2 }}>{new Date(m.at).toLocaleString()}</div>
                      </div>
                    );
                  })}
                </div>
                <form onSubmit={send} style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid var(--border)" }}>
                  <input className="dash-input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" />
                  <button type="submit" className="dash-btn dash-btn-g">Send</button>
                </form>
              </>
            )}
          </Card>
        </div>
      )}
    </>
  );
};

export default MessagesPage;
