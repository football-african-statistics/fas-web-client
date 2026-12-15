/** Utilidades del campo de fecha DD/MM/YYYY del panel admin. */

/** YYYY-MM-DD → DD/MM/YYYY (valor que ve el usuario). */
export const isoToDisplayDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

/** DD/MM/YYYY → YYYY-MM-DD (valor que se envía a la API); "" si está incompleto. */
export const displayToIsoDate = (text) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(text ?? "").trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
};

/** Enmascarado progresivo mientras se escribe: 12 → 12/ → 12/03 → 12/03/1990. */
export const maskDate = (raw) => {
  const digits = String(raw ?? "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};