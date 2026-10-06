# Competiciones internacionales (ESPN)

Genera `src/features/competitions/data/international.json` con las competiciones africanas de selecciones (AFCON,
clasificación AFCON, clasificación africana al Mundial, CHAN y WAFCON) y de clubes (CAF Champions League y Copa
Confederación). Para cada una incluye la edición, los grupos con su clasificación, todos los partidos (ronda,
fecha, marcador, penaltis, estadio y árbitro), los logos y las designaciones arbitrales.

```bash
pnpm data:international
```

1. **`1-fetch.mjs`**
   - Datos: scoreboard de ESPN mes a mes (`site.api.espn.com/.../scoreboard?dates=YYYYMM`; los rangos de fechas
     devuelven 400) y las clasificaciones.
   - Enlaces: cada selección se enlaza por ISO. Cada club se enlaza con un club de nuestras ligas
     (`findClubAnywhere`): por nombre exacto, alias (`CLUB_ALIAS`) o palabras en común, y el país del estadio solo
     desempata.
   - Clubes sudaneses: juegan como locales en Libia, así que van por alias.
   - País fijado: `CLUB_COUNTRY` da el país de los clubes que no tienen estadio en ESPN.
   - Clubes de la CAF que ya han jugado: se descarga también la edición anterior, para tener su campeón.
2. **`2-logos.mjs`**
   - Logos que ESPN no tiene o trae con su escudo gris genérico: el del infobox de Wikipedia (CHAN, WAFCON, Copa
     Confederación) o el de la competición madre (la clasificación AFCON usa el de la AFCON).
   - Logo de la CAF (`caf.png`): la web lo usa cuando algo no tiene logo (nunca iniciales).
3. **`3-officials.mjs`**
   - Árbitro de cada partido: `summary?event=<id>` → `gameInfo.officials`.
   - Se cruza con la lista FIFA (`fifaReferees.json`) por nombre, en cualquier orden y con una letra de tolerancia.
   - Escribe el campo `referee` en cada partido y `src/features/directories/data/cafAppointments.json`, que da las
     insignias FIFA / CAF de los árbitros.
   - La clasificación al Mundial la designa la FIFA, así que no cuenta para la insignia CAF.
   - Caché de resúmenes en `.cache/international-officials.json`.

La web corrige al leer algunas cosas de ESPN (`src/features/competitions/data/international.js`):

- Partidos aplazados duplicados: se descarta el aplazado.
- Ganador: sale del marcador, porque el campo `winner` puede venir mal (final de la AFCON 2025).
- Grupos de ediciones sin clasificación: se calculan a partir de los partidos.
- Campeón: sale de la final (ida y vuelta y penaltis).
