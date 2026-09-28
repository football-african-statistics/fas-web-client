/**
 * Flujo de autenticación contra la API GraphQL (estilo AWS Cognito).
 *
 * Flujo típico:
 *   1. signUp  -> signUpConfirm (con el código del email)
 *   2. signIn  -> si mfaRequired, usar `session` + código en verifyMfa
 *               -> si no, ya devuelve los tokens
 *   3. (opcional) setupMfa -> verifyMfaSetup para activar MFA
 *
 * Las funciones que devuelven tokens los guardan vía authToken.js, de modo que
 * el graphqlClient los adjunta automáticamente en requests protegidas.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { setTokens } from "../../../lib/authToken";

/* ─────────────── Mutations ─────────────── */

const SIGN_UP = `
  mutation SignUp($input: SignUpInput!) {
    signUp(input: $input) { userSub confirmed }
  }
`;

const SIGN_UP_CONFIRM = `
  mutation SignUpConfirm($input: ConfirmSignUpInput!) {
    signUpConfirm(input: $input) { confirmed }
  }
`;

const SIGN_IN = `
  mutation SignIn($input: SignInInput!) {
    signIn(input: $input) {
      mfaRequired
      session
      accessToken
      idToken
      refreshToken
    }
  }
`;

const VERIFY_MFA = `
  mutation VerifyMfa($input: VerifyMfaInput!) {
    verifyMfa(input: $input) { accessToken idToken refreshToken }
  }
`;

const SETUP_MFA = `
  mutation SetupMfa($input: SetupMfaInput!) {
    setupMfa(input: $input) { secretCode }
  }
`;

const VERIFY_MFA_SETUP = `
  mutation VerifyMfaSetup($input: VerifyMfaSetupInput!) {
    verifyMfaSetup(input: $input) { mfaEnabled }
  }
`;

const FORGOT_PASSWORD = `
  mutation ForgotPassword($input: ForgotPasswordInput!) {
    forgotPassword(input: $input) { confirmed }
  }
`;

const FORGOT_PASSWORD_CONFIRM = `
  mutation ForgotPasswordConfirm($input: ForgotPasswordConfirmInput!) {
    forgotPasswordConfirm(input: $input) { confirmed }
  }
`;

/* ─────────────── Query ─────────────── */

const ROLE_PERMISSIONS = `
  query RolePermissions($roleCode: String) {
    rolePermissions(roleCode: $roleCode)
  }
`;

/* ─────────────── Requests ─────────────── */

/** @param {{email,password,userType}} input — userType en MAYÚSCULAS (UserType!). */
export async function signUp(input) {
  const data = await graphqlRequest(SIGN_UP, { input });
  return data.signUp;
}

/** @param {{email,code}} input */
export async function signUpConfirm(input) {
  const data = await graphqlRequest(SIGN_UP_CONFIRM, { input });
  return data.signUpConfirm;
}

/**
 * @param {{email,password}} input
 * Si mfaRequired es false, persiste los tokens. Si es true, devuelve `session`
 * para usar en verifyMfa (no hay tokens todavía).
 */
export async function signIn(input) {
  const data = await graphqlRequest(SIGN_IN, { input });
  const res = data.signIn;
  if (!res.mfaRequired && res.accessToken) {
    setTokens({
      accessToken: res.accessToken,
      idToken: res.idToken,
      refreshToken: res.refreshToken,
    });
  }
  return res;
}

/** @param {{email,code,session}} input — completa el login con MFA y persiste tokens. */
export async function verifyMfa(input) {
  const data = await graphqlRequest(VERIFY_MFA, { input });
  setTokens(data.verifyMfa);
  return data.verifyMfa;
}

/** Inicia el alta de MFA para el usuario logueado. @param {{accessToken}} input */
export async function setupMfa(input) {
  const data = await graphqlRequest(SETUP_MFA, { input }, { auth: true });
  return data.setupMfa;
}

/** Confirma el alta de MFA. @param {{accessToken,code}} input */
export async function verifyMfaSetup(input) {
  const data = await graphqlRequest(VERIFY_MFA_SETUP, { input }, { auth: true });
  return data.verifyMfaSetup;
}

/** Inicia el reseteo de contraseña: el backend envía un código al email. @param {{email}} input */
export async function forgotPassword(input) {
  const data = await graphqlRequest(FORGOT_PASSWORD, { input });
  return data.forgotPassword;
}

/** Confirma el reseteo con código + nueva contraseña. @param {{email,code,newPassword}} input */
export async function forgotPasswordConfirm(input) {
  const data = await graphqlRequest(FORGOT_PASSWORD_CONFIRM, { input });
  return data.forgotPasswordConfirm;
}

/**
 * Códigos de permiso de un rol (p. ej. COACH → ["teams:read", …]).
 * Usa `rolePermissions(roleCode)`: `permissions` no admite filtro por rol.
 */
export async function fetchPermissions(role, { signal } = {}) {
  const data = await graphqlRequest(ROLE_PERMISSIONS, { roleCode: role }, { signal });
  return data.rolePermissions;
}

/* ─────────────── Roles y cuentas (administración) ─────────────── */

const ROLES_QUERY = `
  query Roles {
    roles { id code name description isActive }
  }
`;

const PERMISSION_CATALOG_QUERY = `
  query PermissionCatalog {
    permissions { id code module description }
  }
`;

const USER_EXISTS_QUERY = `
  query UserExistsByEmail($email: String!) {
    userExistsByEmail(email: $email)
  }
`;

const ASSIGN_ROLE = `
  mutation AssignRoleByEmail(
    $email: String!
    $roleCode: String!
    $firstName: String
    $lastName: String
    $phone: String
    $city: String
    $country: String
  ) {
    assignRoleByEmail(
      email: $email
      roleCode: $roleCode
      firstName: $firstName
      lastName: $lastName
      phone: $phone
      city: $city
      country: $country
    )
  }
`;

const REMOVE_ROLE = `
  mutation RemoveRoleByEmail($email: String!, $roleCode: String!) {
    removeRoleByEmail(email: $email, roleCode: $roleCode)
  }
`;

/** Roles de la plataforma (SUPER_ADMIN, CLUB_ADMIN, COACH, REFEREE, PREMIUM, PUBLIC…). */
export async function fetchRoles({ signal } = {}) {
  const data = await graphqlRequest(ROLES_QUERY, {}, { signal });
  return data.roles;
}

/** Catálogo completo de permisos, con su módulo. */
export async function fetchPermissionCatalog({ signal } = {}) {
  const data = await graphqlRequest(PERMISSION_CATALOG_QUERY, {}, { signal });
  return data.permissions;
}

/** ¿Existe ya una cuenta con este email? (útil antes del registro). */
export async function userExistsByEmail(email, { signal } = {}) {
  const data = await graphqlRequest(USER_EXISTS_QUERY, { email }, { signal });
  return data.userExistsByEmail;
}

/**
 * Asigna un rol a una cuenta por email (SUPER_ADMIN). Si la cuenta no existe
 * el backend la crea con los datos de perfil opcionales.
 * @param {{email: string, roleCode: string, firstName?: string, lastName?: string, phone?: string, city?: string, country?: string}} input
 */
export async function assignRoleByEmail(input) {
  const data = await graphqlRequest(ASSIGN_ROLE, input, { auth: true });
  return data.assignRoleByEmail;
}

/** Quita un rol a una cuenta por email (SUPER_ADMIN). Devuelve Boolean. */
export async function removeRoleByEmail({ email, roleCode }) {
  const data = await graphqlRequest(REMOVE_ROLE, { email, roleCode }, { auth: true });
  return data.removeRoleByEmail;
}
