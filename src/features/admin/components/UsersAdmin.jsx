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
  const [createOpen, setCreateOpen] = useState(false);
  return (
    <DashSection
      id="users"
      title={t("sections.users")}
      icon="👥"
      actions={
        <DashAction permission="roles:assign" onClick={() => setCreateOpen(true)}>
          {t("actions.createUser", "Create user")}
        </DashAction>
      }
    >
      <UsersTable />
      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </DashSection>
  );
};

export default UsersAdmin;
