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
import { setTokens, getTokens, getIdTokenClaims } from "../../../lib/authToken";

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


const REFRESH_TOKEN = `
  mutation RefreshToken($input: RefreshTokenInput!) {
    refreshToken(input: $input) {
      accessToken
      idToken
      refreshToken
    }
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


/**
 * Renueva los tokens de sesión usando el refreshToken almacenado y el email.
 * @param {{ refreshToken?: string, email?: string, username?: string }} [params]
 */
export async function refreshSession(params = {}) {
  const currentTokens = getTokens();
  const refreshToken = params.refreshToken || currentTokens?.refreshToken;
  const claims = getIdTokenClaims();
  const email = params.email || claims?.email;
  // Cognito exige el SECRET_HASH con el Username real (`sub`), no con el email.
  const username = params.username || claims?.['cognito:username'] || claims?.sub;

  if (!refreshToken || !email) {
    throw new Error("No hay refreshToken o email disponible para renovar la sesión");
  }

  const data = await graphqlRequest(
    REFRESH_TOKEN,
    { input: { refreshToken, email, ...(username ? { username } : {}) } },
    { auth: false, skipRefresh: true }
  );

  const res = data.refreshToken;
  if (res?.idToken) {
    setTokens({
      accessToken: res.accessToken,
      idToken: res.idToken,
      refreshToken: res.refreshToken || refreshToken,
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

const ADMIN_CREATE_USER = `
  mutation AdminUserCreate($input: AdminCreateUserInput!) {
    adminUserCreate(input: $input) { id email roles }
  }
`;

const ADMIN_UPDATE_USER = `
  mutation AdminUserUpdate($input: AdminUpdateUserInput!) {
    adminUserUpdate(input: $input)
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

/**
 * Alta completa desde el panel: crea la cuenta (Cognito + contraseña),
 * la vincula, asigna rol y, opcionalmente, el scope editorial.
 * @param {{email:string,password:string,roleCode:string,firstName?:string,lastName?:string,phone?:string,scopeType?:string,countryCode?:string,competitionId?:string}}
 */
export async function adminCreateUser(input) {
  const data = await graphqlRequest(ADMIN_CREATE_USER, { input }, { auth: true });
  return data.adminUserCreate;
}

/** Edita una cuenta existente (contraseña opcional, rol y scope). */
export async function adminUpdateUser(input) {
  const data = await graphqlRequest(ADMIN_UPDATE_USER, { input }, { auth: true });
  return data.adminUserUpdate;
}

/** Quita un rol a una cuenta por email (SUPER_ADMIN). Devuelve Boolean. */
export async function removeRoleByEmail({ email, roleCode }) {
  const data = await graphqlRequest(REMOVE_ROLE, { email, roleCode }, { auth: true });
  return data.removeRoleByEmail;
}

const USERS_QUERY = `
  query Users($page: Int, $limit: Int, $role: String, $email: String) {
    users(page: $page, limit: $limit, role: $role, email: $email) {
      items { id email roles createdAt updatedAt }
      total
      page
      limit
    }
  }
`;

const USER_SUSPEND = `
  mutation UserSuspend($email: String!) {
    userSuspend(email: $email)
  }
`;

const USER_REACTIVATE = `
  mutation UserReactivate($email: String!) {
    userReactivate(email: $email)
  }
`;

const USER_DELETE = `
  mutation UserDelete($email: String!) {
    userDelete(email: $email)
  }
`;

/**
 * Cuentas de la plataforma (SUPER_ADMIN), filtrables por rol o email.
 * Devuelve { items, total, page, limit } (sin `meta`, a diferencia del resto).
 */
export async function fetchUsers({ page = 1, limit = 50, role, email, signal } = {}) {
  const data = await graphqlRequest(USERS_QUERY, { page, limit, role, email }, { auth: true, signal });
  return data.users;
}

/** Suspende una cuenta por email (SUPER_ADMIN). Devuelve Boolean. */
export async function suspendUser(email) {
  const data = await graphqlRequest(USER_SUSPEND, { email }, { auth: true });
  return data.userSuspend;
}

/** Reactiva una cuenta suspendida (SUPER_ADMIN). Devuelve Boolean. */
export async function reactivateUser(email) {
  const data = await graphqlRequest(USER_REACTIVATE, { email }, { auth: true });
  return data.userReactivate;
}

/** Elimina la cuenta en Cognito y en la BD local para poder registrarla de nuevo. */
export async function deleteUser(email) {
  const data = await graphqlRequest(USER_DELETE, { email }, { auth: true });
  return data.userDelete;
}

/* ─────────────── Acceso editorial y auditoría (FP-69) ─────────────── */

const EDITOR_SCOPE_FIELDS = `
  id
  scopeType
  countryCode
  competitionId
  assignedBy
  assignedAt
`;

const MY_EDITOR_ACCESS = `
  query MyEditorAccess {
    myEditorAccess {
      userId
      roles
      scopes { ${EDITOR_SCOPE_FIELDS} }
    }
  }
`;

const USER_EDITOR_ACCESS = `
  query UserEditorAccess($userId: ID!) {
    userEditorAccess(userId: $userId) {
      userId
      email
      roles
      scopes { ${EDITOR_SCOPE_FIELDS} }
    }
  }
`;

const EDITOR_SCOPE_ASSIGN = `
  mutation EditorScopeAssign($input: AssignEditorScopeInput!) {
    editorScopeAssign(input: $input) { ${EDITOR_SCOPE_FIELDS} }
  }
`;

const EDITOR_SCOPE_REVOKE = `
  mutation EditorScopeRevoke($input: RevokeEditorScopeInput!) {
    editorScopeRevoke(input: $input)
  }
`;

const AUDIT_LOGS = `
  query AuditLogs(
    $page: Int
    $limit: Int
    $actorSub: String
    $action: String
    $entityType: String
    $entityId: String
    $outcome: String
    $countryCode: String
    $competitionId: ID
    $from: DateTime
    $to: DateTime
  ) {
    auditLogs(
      page: $page
      limit: $limit
      actorSub: $actorSub
      action: $action
      entityType: $entityType
      entityId: $entityId
      outcome: $outcome
      countryCode: $countryCode
      competitionId: $competitionId
      from: $from
      to: $to
    ) {
      items {
        id
        actorSub
        actorEmail
        actorRole
        action
        serviceName
        entityType
        entityId
        countryCode
        competitionId
        payloadJson
        outcome
        errorMessage
        createdAt
      }
      total
      page
      limit
    }
  }
`;

/** Roles y scopes editoriales del usuario autenticado. */
export async function fetchMyEditorAccess({ signal } = {}) {
  const data = await graphqlRequest(MY_EDITOR_ACCESS, {}, { auth: true, signal });
  return data.myEditorAccess;
}

/** Roles y scopes editoriales de un usuario (SUPER_ADMIN/ADMIN/OPERATOR). */
export async function fetchUserEditorAccess(userId, { signal } = {}) {
  const data = await graphqlRequest(USER_EDITOR_ACCESS, { userId }, { auth: true, signal });
  return data.userEditorAccess;
}

/** Asigna un scope COUNTRY (ISO alpha-2) o LEAGUE (UUID de competición). */
export async function assignEditorScope(input) {
  const data = await graphqlRequest(EDITOR_SCOPE_ASSIGN, { input }, { auth: true });
  return data.editorScopeAssign;
}

/** Revoca un scope editorial de un usuario. Devuelve Boolean. */
export async function revokeEditorScope(input) {
  const data = await graphqlRequest(EDITOR_SCOPE_REVOKE, { input }, { auth: true });
  return data.editorScopeRevoke;
}

/**
 * Consulta paginada del log de auditoría.
 * @param {{page?:number,limit?:number,actorSub?:string,action?:string,entityType?:string,entityId?:string,outcome?:string,countryCode?:string,competitionId?:string,from?:string,to?:string}} [filters]
 */
export async function fetchAuditLogs(filters = {}, { signal } = {}) {
  const { page = 1, limit = 50, ...rest } = filters;
  const data = await graphqlRequest(AUDIT_LOGS, { page, limit, ...rest }, { auth: true, signal });
  return data.auditLogs;
}

/* ─────────────── Cuenta propia (perfil, contraseña, MFA) ─────────────── */

const MY_PROFILE_UPDATE = `
  mutation MyProfileUpdate($input: UpdateProfileInput!) {
    myProfileUpdate(input: $input)
  }
`;

const PASSWORD_CHANGE = `
  mutation PasswordChange($input: ChangePasswordInput!) {
    passwordChange(input: $input)
  }
`;

const MFA_DISABLE = `
  mutation MfaDisable($input: SetupMfaInput!) {
    mfaDisable(input: $input)
  }
`;

/**
 * Actualiza el perfil del usuario logueado. Devuelve Boolean.
 * @param {{accessToken: string, firstName?: string, lastName?: string, phone?: string}} input
 */
export async function updateMyProfile(input) {
  const data = await graphqlRequest(MY_PROFILE_UPDATE, { input }, { auth: true });
  return data.myProfileUpdate;
}

/**
 * Cambia la contraseña del usuario logueado. Devuelve Boolean.
 * @param {{accessToken: string, previousPassword: string, newPassword: string}} input
 */
export async function changePassword(input) {
  const data = await graphqlRequest(PASSWORD_CHANGE, { input }, { auth: true });
  return data.passwordChange;
}

/** Desactiva el MFA del usuario logueado. @param {{accessToken}} input */
export async function disableMfa(input) {
  const data = await graphqlRequest(MFA_DISABLE, { input }, { auth: true });
  return data.mfaDisable;
}
