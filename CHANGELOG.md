# Changelog

## 2026-09-28 — Integración completa con la API GraphQL

El cliente pasa a usar **todas** las operaciones que expone la API (158) y sus 165 documentos GraphQL validan
contra el schema real. Detalle técnico en [API_INTEGRATION.md](API_INTEGRATION.md).

### Añadido

- **Competiciones**: temporadas, competiciones y fases (API, hooks y paneles de admin); páginas de AFCON,
  CAF Champions League, CAF Confederation Cup, CHAN, eliminatorias mundialistas y `LeaguePage` conectadas a
  `standings`, `topScorers`, `topMinutesPlayers` y `cupBracket`; nueva ruta `/league/:competitionId`.
- **Generación de calendarios** en el admin: liga (todos contra todos), copa (a 1 o 2 partidos) e híbrida
  (grupos + eliminatoria).
- **Partidos**: jornadas y partidos (CRUD + carga de resultados), eventos, estadísticas por equipo y jugador;
  Match Center y ficha de partido con goleadores, estadísticas, alineaciones y terna arbitral; últimos partidos
  y medias de temporada en `ClubPage`.
- **Arbitraje**: designación y publicación de la terna, evaluaciones y medias; `RefereeDashboard` con perfil,
  designaciones y evaluaciones reales (vínculo cuenta ↔ ficha de árbitro).
- **Estadísticas**: `StatsHubPage` con selector de competición; estadísticas de temporada en `ComparePage` y
  `PlayerDashboard` (`playerSeasonStats`, no documentada pero disponible en la API).
- **Selecciones**: `NationalSquadPage` con el read model `nationalTeamSquad` (caps, valor, capitán,
  seleccionador, ranking FIFA, historial AFCON); nueva ruta `/national-squad/:teamId`.
- **Usuarios y roles**: asignar/quitar rol por email y catálogo de roles con permisos en el admin; aviso de
  email ya registrado en el registro.
- **Suscripciones**: planes y categorías contra la API (antes Redux), suscripciones por usuario con alta
  manual y reembolso, suscripción real en "Mi cuenta".
- **CountryPage**: divisiones reales del país (masculinas y femeninas) enlazadas a su liga.
- **Páginas de detalle**: `/coach-history/:id`, `/coach-scores/:id`, `/tactical-attributes/:id` y
  `/match-event/:id`, con enlaces desde el admin, la ficha de partido y `CoachPage`.
- Utilidades: `src/lib/dateTime.js`, `src/lib/entityLink.js`, `src/lib/myRefereeLink.js`,
  `RecordDetail`, `MatchPicker`, `src/test/graphqlMock.js`.
- Script `pnpm validate:graphql` (`scripts/validate-graphql.mjs`); `graphql` pasa a ser devDependency explícita.
- Traducciones de las nuevas secciones y acciones en los 5 idiomas.
- Informe para backend: `reports/FAS-peticiones-backend-2026-09-28.pdf`.

### Cambiado

- `CrudPanel`: `onDelete` opcional, props `toolbar` y `headerActions`; la columna de acciones se oculta si no
  hay acciones. Compatible con los paneles existentes.
- `myPlayerLink` reimplementado sobre `createEntityLink` (misma API pública).
- `playersApi` y `competitionsApi` usan el helper de fechas compartido.
- Menú del admin: la entrada `matchRecords` (sin sección) se sustituye por las secciones reales de partidos.

### Corregido

- **Editar desde el admin fallaba en 13 entidades**: las mutations `*Update` enviaban el `id` como argumento
  aparte y la API solo acepta `input` con el `id` dentro (equipos, destacados, jugadores, entrenadores y su
  historial/atributos/valoraciones, países, ciudades, estadios, confederaciones, federaciones, asociaciones).
- **CI y Docker rotos desde la migración a pnpm** (`5e83e4d`): `ci.yml` y el `Dockerfile` seguían usando
  `npm ci` / `cache: npm` sin `package-lock.json`. Ahora usan pnpm (`pnpm/action-setup`, `cache: pnpm`,
  `pnpm install --frozen-lockfile`, corepack en Docker) y la versión queda fijada en `packageManager` (`pnpm@10.34.5`).
- `fetchPermissions` usaba `permissions(role:)`, que la API rechaza; ahora usa `rolePermissions(roleCode)`.

### Tests

- 125 archivos / 435 tests en verde (antes 107 / 366). Tests nuevos para todas las capas de API añadidas,
  helpers de mapeo y cada página/panel en sus caminos mock y API.
