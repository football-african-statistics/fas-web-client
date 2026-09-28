/**
 * Vínculo cliente entre una cuenta de auth y una entidad real de la API
 * (jugador, árbitro…), persistido en localStorage por email.
 *
 * Las entidades del backend no tienen ningún campo que las asocie a una cuenta
 * (no hay email/accountId), así que el propio usuario elige "su" registro y
 * esa elección se guarda aquí para que "Mi Panel" la use.
 */
export function createEntityLink(storageKey) {
  const readMap = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const writeMap = (map) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(map));
    } catch {
      /* ignore quota / privacy-mode errors */
    }
  };

  return {
    /** Id vinculado a este email, o null si no ha elegido ninguno. */
    get: (email) => (email ? readMap()[email] ?? null : null),
    /** Vincula `id` como la entidad real de `email`. */
    set: (email, id) => {
      if (!email) return;
      writeMap({ ...readMap(), [email]: id });
    },
    /** Quita el vínculo de `email`. */
    clear: (email) => {
      if (!email) return;
      const map = readMap();
      delete map[email];
      writeMap(map);
    },
  };
}
