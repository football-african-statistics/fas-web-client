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
  const [modal, setModal] = useState({ open: false, user: null });
  const openCreate = () => setModal({ open: true, user: null });
  const closeModal = () => setModal({ open: false, user: null });
  return (
    <DashSection
      id="users"
      title={t("sections.users")}
      icon="users"
      actions={
        <DashAction permission="roles:assign" onClick={openCreate}>
          {t("actions.createUser", "Create user")}
        </DashAction>
      }
    >
      <UsersTable onEditUser={(u) => setModal({ open: true, user: u })} />
      <CreateUserModal
        open={modal.open}
        user={modal.user}
        onClose={closeModal}
      />
    </DashSection>
  );
};

export default UsersAdmin;
