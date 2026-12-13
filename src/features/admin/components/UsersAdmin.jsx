import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashAction from "../../dashboard/components/DashAction";
import UsersTable from "./UsersTable";
import RoleAssignment from "./RoleAssignment";

/**
 * CRUD de usuarios: tabla de usuarios + asignación de rol por email. Son la
 * unidad funcional de "gestión de usuarios", por eso van en la misma ruta.
 */
const UsersAdmin = () => {
  const { t } = useTranslation();
  return (
    <DashSection
      id="users"
      title={t("sections.users")}
      icon="👥"
      actions={
        <DashAction
          permission="roles:assign"
          onClick={() => {
            const input = document.getElementById("role-assignment-email");
            input?.scrollIntoView({ behavior: "smooth", block: "center" });
            input?.focus({ preventScroll: true });
          }}
        >
          {t("actions.assignRole", "Assign role")}
        </DashAction>
      }
    >
      <UsersTable />
      <RoleAssignment />
    </DashSection>
  );
};

export default UsersAdmin;
