/**
 * Hooks de TanStack Query para membership / checkout (checkoutApi.js).
 *
 * - usePlans / useCategories: listado público de planes y categorías.
 * - useCheckout: mutation que inicia el pago y devuelve redirectUrl + invoiceNumber.
 * - usePaymentStatus: polling del estado del pago hasta COMPLETED / FAILED.
 * - useUserSubscription: suscripción del usuario logueado (requiere auth).
 * - Admin: useCreatePlan / useCreateCategory / useUserSubscriptions /
 *   useCreateUserSubscription / useRefundSubscription (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchPlans,
  fetchCategories,
  checkoutSubscription,
  fetchPaymentStatus,
  fetchUserSubscription,
  createPlan,
  createCategory,
  fetchUserSubscriptions,
  createUserSubscription,
  refundSubscription,
  updatePlan,
  deletePlan,
  updateCategory,
  deleteCategory,
} from "../api/checkoutApi";

export const membershipKeys = {
  plans: (page, limit) => ["membership", "plans", { page, limit }],
  categories: (page, limit) => ["membership", "categories", { page, limit }],
  paymentStatus: (invoiceNumber) => ["membership", "paymentStatus", invoiceNumber],
  userSubscription: () => ["membership", "userSubscription"],
  userSubscriptions: (userId) => ["membership", "userSubscriptions", userId],
};

/** Estados terminales del pago — cuando se alcanzan, se detiene el polling. */
const TERMINAL_PAYMENT_STATUSES = ["COMPLETED", "FAILED"];

/** Lista de planes (público). */
export function usePlans({ page = 1, limit = 50 } = {}) {
  return useQuery({
    queryKey: membershipKeys.plans(page, limit),
    queryFn: ({ signal }) => fetchPlans({ page, limit, signal }),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

/** Lista de categorías (público). */
export function useCategories({ page = 1, limit = 50 } = {}) {
  return useQuery({
    queryKey: membershipKeys.categories(page, limit),
    queryFn: ({ signal }) => fetchCategories({ page, limit, signal }),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

/**
 * Mutation de checkout. Recibe el CheckoutSubscriptionInput completo y devuelve
 * { invoiceNumber, status, redirectUrl, message }.
 */
export function useCheckout() {
  return useMutation({ mutationFn: checkoutSubscription });
}

/**
 * Polling del estado del pago. Refetch cada `intervalMs` hasta que el
 * paymentStatus sea terminal (COMPLETED / FAILED) o se deshabilite.
 * @param {string|null} invoiceNumber
 * @param {{ enabled?: boolean, intervalMs?: number }} [options]
 */
export function usePaymentStatus(invoiceNumber, { enabled = true, intervalMs = 4000 } = {}) {
  return useQuery({
    queryKey: membershipKeys.paymentStatus(invoiceNumber),
    queryFn: ({ signal }) => fetchPaymentStatus(invoiceNumber, { signal }),
    enabled: enabled && !!invoiceNumber,
    refetchInterval: (query) => {
      const status = query.state.data?.paymentStatus;
      return status && TERMINAL_PAYMENT_STATUSES.includes(status) ? false : intervalMs;
    },
  });
}

/** Suscripción del usuario logueado (requiere auth). */
export function useUserSubscription({ enabled = true } = {}) {
  return useQuery({
    queryKey: membershipKeys.userSubscription(),
    queryFn: ({ signal }) => fetchUserSubscription({ signal }),
    enabled,
  });
}

/* ─────────────── Administración ─────────────── */

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPlan,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership", "plans"] }),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership", "categories"] }),
  });
}

export function useUserSubscriptions(userId) {
  return useQuery({
    queryKey: membershipKeys.userSubscriptions(userId),
    queryFn: ({ signal }) => fetchUserSubscriptions(userId, { limit: 50, signal }),
    enabled: Boolean(userId),
  });
}

export function useCreateUserSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createUserSubscription,
    onSuccess: (_, input) => qc.invalidateQueries({ queryKey: membershipKeys.userSubscriptions(input.userId) }),
  });
}

/** Reembolso: recibe { subscriptionId, reason, userId } (userId solo para invalidar). */
export function useRefundSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ subscriptionId, reason }) => refundSubscription(subscriptionId, reason),
    onSuccess: (_, { userId }) => qc.invalidateQueries({ queryKey: membershipKeys.userSubscriptions(userId) }),
  });
}

export default useCheckout;

/* ─────────────── Edición de planes y categorías ─────────────── */

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updatePlan(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership", "plans"] }),
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deletePlan,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership", "plans"] }),
  });
}

/* Una categoría cambia también la agrupación de los planes. */
export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCategory(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership"] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["membership"] }),
  });
}
