import { useMutation } from "@tanstack/react-query";
import { processPayment } from "../api/checkoutApi";

/**
 * Hook de react-query para el pago (mock, ver checkoutApi.js). Mantiene la misma
 * forma que el resto de mutaciones de la app (useAuthApi), de modo que al llegar
 * el backend real solo cambie la implementación de `processPayment`.
 */
export const useCheckout = () => useMutation({ mutationFn: processPayment });

export default useCheckout;
