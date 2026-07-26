/**
 * MOCK del flujo de eventos en tiempo real (FAS-024 / FAS-025). En producción
 * esto sería una GraphQL Subscription / WebSocket:
 *   dato → normalización → persistencia → evento → read model → cliente.
 * Aquí emitimos eventos sintéticos a intervalos. Un único intervalo alimenta a
 * todos los suscriptores; se detiene cuando no queda ninguno.
 *
 * Cuando el backend exista, sustituir `subscribeLiveFeed` por la suscripción real
 * (misma forma: recibe un callback (event) y devuelve una función para cancelar).
 */
const TEAMS = ["Al Ahly", "Zamalek", "Pyramids", "Wydad", "Raja", "Espérance", "Sundowns", "TP Mazembe", "Canon Yaoundé", "Coton Sport"];
const PLAYERS = ["S. Mané", "M. Salah", "A. Hakimi", "V. Osimhen", "S. Boulaya", "F. Zizo", "P. Onana"];
const CLUBS_EU = ["Arsenal", "PSG", "Al Nassr", "Marseille", "Galatasaray", "Real Betis"];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

const TEMPLATES = [
  { type: "goal", make: () => `⚽ GOAL — ${pick(TEAMS)} lead vs ${pick(TEAMS)} (${rnd(1, 89)}')` },
  { type: "result", make: () => { const h = pick(TEAMS); let a = pick(TEAMS); while (a === h) a = pick(TEAMS); return `🏁 FT — ${h} ${rnd(0, 3)}-${rnd(0, 3)} ${a}`; } },
  { type: "transfer", make: () => `🔁 ${pick(PLAYERS)} joins ${pick(CLUBS_EU)} — confirmed` },
];

const subscribers = new Set();
let timer = null;
let seq = 0;

const emit = () => {
  const tpl = pick(TEMPLATES);
  const event = { id: `ev-${Date.now()}-${seq++}`, type: tpl.type, text: tpl.make(), at: new Date().toISOString() };
  subscribers.forEach((cb) => cb(event));
};

/**
 * Suscribe un callback al flujo de eventos.
 * @param {(event:{id:string,type:string,text:string,at:string})=>void} cb
 * @returns {() => void} función para cancelar la suscripción.
 */
export function subscribeLiveFeed(cb, { intervalMs = 6000 } = {}) {
  subscribers.add(cb);
  if (!timer) timer = setInterval(emit, intervalMs);
  return () => {
    subscribers.delete(cb);
    if (subscribers.size === 0 && timer) { clearInterval(timer); timer = null; }
  };
}
