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

const PERMISSIONS = `
  query Permissions($role: String!) {
    permissions(role: $role)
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

/** Permisos asociados a un rol (SUPER_ADMIN | ADMIN | EDITOR | VIEWER). */
export async function fetchPermissions(role, { signal } = {}) {
  const data = await graphqlRequest(PERMISSIONS, { role }, { auth: true, signal });
  return data.permissions;
}
