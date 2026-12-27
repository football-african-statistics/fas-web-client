import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import RoleAssignment from "./RoleAssignment";

/**
 * Modal de alta/gestión de acceso. Envuelve RoleAssignment para que la tabla
 * de Users quede limpia y el alta completa esté a un clic.
 */
const CreateUserModal = ({ open, onClose }) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.6)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="rounded-lg p-6 mx-4 shadow-xl"
        style={{
          background: "var(--card1, #1e1e2e)",
          border: "1px solid var(--border)",
          width: "min(640px, 94vw)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t("actions.createUser", "Create user")}
      >
        <RoleAssignment onClose={onClose} />
      </div>
    </div>
  );
};

export default CreateUserModal;
