import { useSelector } from "react-redux";
import { useCallback } from "react";
import { selectRole } from "../../../app/slices/authSlice";
import { roleHasPermission } from "../config/roles";

/**
 * Permission helpers bound to the current user's role.
 *   const { can } = usePermissions();
 *   can("transfers:manage")          // boolean
 *   can(["a", "b"])                  // any of
 *   can(["a", "b"], { mode: "all" }) // all of
 */
export const usePermissions = () => {
  const role = useSelector(selectRole);

  const can = useCallback(
    (permission, { mode = "any" } = {}) => {
      if (!role) return false;
      const list = Array.isArray(permission) ? permission : [permission];
      if (list.length === 0) return true;
      return mode === "all"
        ? list.every((p) => roleHasPermission(role, p))
        : list.some((p) => roleHasPermission(role, p));
    },
    [role],
  );

  return { role, can };
};

export default usePermissions;
