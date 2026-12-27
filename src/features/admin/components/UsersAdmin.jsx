import { useState } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashAction from "../../dashboard/components/DashAction";
import UsersTable from "./UsersTable";
import CreateUserModal from "./CreateUserModal";

/**
 * Gestión de usuarios: tabla de cuentas + modal de alta completa (contraseña,
 * rol y scope editorial) y revocación de roles (FP-69).
 */
const UsersAdmin = () => {
  const { t } = useTranslation();
  const [modal, setModal] = useState({ open: false, userId: "" });
  const openCreate = () => setModal({ open: true, userId: "" });
  const closeModal = () => setModal({ open: false, userId: "" });
  return (
    <DashSection
      id="users"
      title={t("sections.users")}
      icon="👥"
      actions={
        <DashAction permission="roles:assign" onClick={openCreate}>
          {t("actions.createUser", "Create user")}
        </DashAction>
      }
    >
      <UsersTable onEditUser={(u) => setModal({ open: true, userId: u.id })} />
      <CreateUserModal
        open={modal.open}
        userId={modal.userId}
        onClose={closeModal}
      />
    </DashSection>
  );
};

export default UsersAdmin;
