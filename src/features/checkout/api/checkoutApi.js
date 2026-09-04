/**
 * Acceso a membership / suscripciones de la API GraphQL (membership-service).
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Flujo público: ver planes → checkout → redirigir a Payit → poll de estado.
 * subscriptionCheckout y paymentStatus son públicos (el usuario aún no está
 * logueado al comprar). subscriptionProfileUser requiere auth (idToken).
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
      items { id code displayName uiSortOrder }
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
