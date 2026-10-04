/**
 * Acceso a membership / suscripciones de la API GraphQL (membership-service).
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Flujo público: ver planes → checkout → redirigir a Payit → poll de estado.
 * subscriptionCheckout y paymentStatus son públicos (el usuario aún no está
 * logueado al comprar). subscriptionProfileUser requiere auth (idToken).
 *
 * Administración (SUPER_ADMIN): CRUD de planes y categorías, suscripciones de
 * un usuario, alta manual y reembolso.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

const PLAN_FIELDS = `
  id
  code
  name
  priceAnnual
  priceMonthly
  requiresVerification
  hasContactAccess
  hasTransferAccess
  category { id code displayName uiSortOrder }
`;

const PAGINATION_META = `total page limit`;

/* ─────────────── Documentos ─────────────── */

const PLANS_QUERY = `
  query SubscriptionPlans($page: Int, $limit: Int) {
    subscriptionPlans(page: $page, limit: $limit) {
      items { ${PLAN_FIELDS} }
      meta { ${PAGINATION_META} }
    }
  }
`;

const CATEGORIES_QUERY = `
  query SubscriptionCategories($page: Int, $limit: Int) {
    subscriptionCategories(page: $page, limit: $limit) {
      items { id code displayName uiSortOrder isActive }
      meta { ${PAGINATION_META} }
    }
  }
`;

const CHECKOUT_MUTATION = `
  mutation Checkout($input: CheckoutSubscriptionInput!) {
    subscriptionCheckout(input: $input) {
      invoiceNumber
      status
      redirectUrl
      message
    }
  }
`;

const PAYMENT_STATUS_QUERY = `
  query PaymentStatus($invoiceNumber: String!) {
    paymentStatus(invoiceNumber: $invoiceNumber) {
      invoiceNumber
      paymentStatus
      subscriptionStatus
      amount
      currency
      paymentDate
    }
  }
`;

const USER_SUBSCRIPTION_QUERY = `
  query SubscriptionProfileUser {
    subscriptionProfileUser {
      id
      status
      startDate
      endDate
      autoRenew
      plan {
        name
        priceAnnual
        priceMonthly
        hasContactAccess
        hasTransferAccess
      }
    }
  }
`;

/* ─────────────── Requests ─────────────── */

/** Lista paginada de planes de suscripción (público, solo activos). */
export async function fetchPlans({ page = 1, limit = 50, signal } = {}) {
  const data = await graphqlRequest(PLANS_QUERY, { page, limit }, { signal });
  return data.subscriptionPlans;
}

/** Lista paginada de categorías de suscripción (público). */
export async function fetchCategories({ page = 1, limit = 50, signal } = {}) {
  const data = await graphqlRequest(CATEGORIES_QUERY, { page, limit }, { signal });
  return data.subscriptionCategories;
}

/**
 * Inicia el checkout de una suscripción (público — crea el usuario al pagar).
 * @param {object} input — CheckoutSubscriptionInput completo.
 * @returns {Promise<{invoiceNumber, status, redirectUrl, message}>}
 */
export async function checkoutSubscription(input) {
  const data = await graphqlRequest(CHECKOUT_MUTATION, { input });
  return data.subscriptionCheckout;
}

/** Estado del pago por número de factura (público, para polling). */
export async function fetchPaymentStatus(invoiceNumber, { signal } = {}) {
  const data = await graphqlRequest(PAYMENT_STATUS_QUERY, { invoiceNumber }, { signal });
  return data.paymentStatus;
}

/** Suscripción del usuario logueado (requiere auth). */
export async function fetchUserSubscription({ signal } = {}) {
  const data = await graphqlRequest(USER_SUBSCRIPTION_QUERY, {}, { auth: true, signal });
  return data.subscriptionProfileUser;
}

/* ─────────────── Administración ─────────────── */

const CATEGORY_FIELDS = `id code displayName uiSortOrder isActive createdAt`;

const USER_SUBSCRIPTION_FIELDS = `
  id
  userId
  planId
  status
  startDate
  endDate
  autoRenew
  createdAt
  plan { id name code priceAnnual }
`;

const PLAN_CREATE = `
  mutation SubscriptionPlanCreate($input: CreateSubscriptionPlanInput!) {
    subscriptionPlanCreate(input: $input) { ${PLAN_FIELDS} isActive }
  }
`;

const CATEGORY_CREATE = `
  mutation SubscriptionCategoryCreate($input: CreateSubscriptionCategoryInput!) {
    subscriptionCategoryCreate(input: $input) { ${CATEGORY_FIELDS} }
  }
`;

const USER_SUBSCRIPTIONS_QUERY = `
  query UserSubscriptions($userId: ID!, $page: Int, $limit: Int) {
    userSubscriptions(userId: $userId, page: $page, limit: $limit) {
      items { ${USER_SUBSCRIPTION_FIELDS} }
      meta { ${PAGINATION_META} totalPages }
    }
  }
`;

const USER_SUBSCRIPTION_CREATE = `
  mutation UserSubscriptionCreate($input: CreateUserSubscriptionInput!) {
    userSubscriptionCreate(input: $input) { ${USER_SUBSCRIPTION_FIELDS} }
  }
`;

const SUBSCRIPTION_REFUND = `
  mutation SubscriptionRefund($subscriptionId: ID!, $reason: String!) {
    subscriptionRefund(subscriptionId: $subscriptionId, reason: $reason)
  }
`;

/**
 * Crea un plan de suscripción.
 * @param {{categoryId: string, code: string, name: string, priceAnnual: number, requiresVerification?: boolean, hasContactAccess?: boolean, hasTransferAccess?: boolean}} input
 */
export async function createPlan(input) {
  const data = await graphqlRequest(PLAN_CREATE, { input }, { auth: true });
  return data.subscriptionPlanCreate;
}

/**
 * Crea una categoría de suscripción (agrupa planes en la página de membresía).
 * @param {{code: string, displayName: string, uiSortOrder?: number, isActive?: boolean}} input
 */
export async function createCategory(input) {
  const data = await graphqlRequest(CATEGORY_CREATE, { input }, { auth: true });
  return data.subscriptionCategoryCreate;
}

/** Suscripciones de un usuario (por su userId). Devuelve { items, meta }. */
export async function fetchUserSubscriptions(userId, { page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(USER_SUBSCRIPTIONS_QUERY, { userId, page, limit }, { auth: true, signal });
  return data.userSubscriptions;
}

/**
 * Da de alta manualmente una suscripción (p. ej. cortesía o pago offline).
 * @param {{userId: string, planId: string, startDate: string, endDate: string, autoRenew?: boolean}} input
 * Las fechas son String en este input (no DateTime): se envían "YYYY-MM-DD".
 */
export async function createUserSubscription(input) {
  const data = await graphqlRequest(USER_SUBSCRIPTION_CREATE, { input }, { auth: true });
  return data.userSubscriptionCreate;
}

/** Reembolsa una suscripción con un motivo. Devuelve Boolean. */
export async function refundSubscription(subscriptionId, reason) {
  const data = await graphqlRequest(SUBSCRIPTION_REFUND, { subscriptionId, reason }, { auth: true });
  return data.subscriptionRefund;
}

const PLAN_UPDATE = `
  mutation SubscriptionPlanUpdate($input: UpdateSubscriptionPlanInput!) {
    subscriptionPlanUpdate(input: $input) { ${PLAN_FIELDS} isActive }
  }
`;

const PLAN_DELETE = `
  mutation SubscriptionPlanDelete($id: ID!) {
    subscriptionPlanDelete(id: $id)
  }
`;

const CATEGORY_UPDATE = `
  mutation SubscriptionCategoryUpdate($input: UpdateSubscriptionCategoryInput!) {
    subscriptionCategoryUpdate(input: $input) { ${CATEGORY_FIELDS} }
  }
`;

const CATEGORY_DELETE = `
  mutation SubscriptionCategoryDelete($id: ID!) {
    subscriptionCategoryDelete(id: $id)
  }
`;

/** Actualiza un plan (el id va dentro de input; admite además `isActive`). */
export async function updatePlan(id, input) {
  const data = await graphqlRequest(PLAN_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.subscriptionPlanUpdate;
}

/** Elimina un plan. Devuelve Boolean. */
export async function deletePlan(id) {
  const data = await graphqlRequest(PLAN_DELETE, { id }, { auth: true });
  return data.subscriptionPlanDelete;
}

/** Actualiza una categoría (el id va dentro de input). */
export async function updateCategory(id, input) {
  const data = await graphqlRequest(CATEGORY_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.subscriptionCategoryUpdate;
}

/** Elimina una categoría. Devuelve Boolean. */
export async function deleteCategory(id) {
  const data = await graphqlRequest(CATEGORY_DELETE, { id }, { auth: true });
  return data.subscriptionCategoryDelete;
}
