/**
 * MOCK de la pasarela de pago. El backend de pagos/suscripciones aún NO existe,
 * así que simulamos el procesamiento con una latencia y un resultado
 * determinista. Cuando el backend esté listo, sustituir `processPayment` por la
 * llamada real (misma forma: recibe { plan, card } y resuelve con un pedido o
 * rechaza con un error), sin tocar hooks ni vistas.
 *
 * Regla mock para poder demostrar la vista de fallo: la tarjeta de prueba
 * `4000 0000 0000 0002` (convención Stripe de "tarjeta rechazada") hace fallar
 * el pago; cualquier otro número válido lo aprueba.
 */
const FAILURE_CARD = "4000000000000002";
const LATENCY_MS = 1100;

const makeOrderId = () =>
  `FAS-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1e4)
    .toString()
    .padStart(4, "0")}`;

/**
 * Procesa un pago (simulado).
 * @param {{ plan: { name: string, price: string }, card: { number: string } }} args
 * @returns {Promise<{ orderId: string, plan: object, amount: string, paidAt: string }>}
 *   resuelve si el pago "se aprueba"; rechaza con Error("payment_declined") si no.
 */
export function processPayment({ plan, card }) {
  const digits = String(card?.number ?? "").replace(/\D/g, "");
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (digits === FAILURE_CARD) {
        reject(new Error("payment_declined"));
        return;
      }
      resolve({
        orderId: makeOrderId(),
        plan,
        amount: plan?.price,
        paidAt: new Date().toISOString(),
      });
    }, LATENCY_MS);
  });
}
