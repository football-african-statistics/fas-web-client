# Changelog

## 2026-10-04 — Fichas de árbitro y academias

### Añadido

- **Ficha de árbitro** (`/referees/:id`): perfil real (federación, escarapela, FIFA, división, ciudad, edad,
  estado), partidos dirigidos enlazados a cada partido (`refereeMatchHistory`), medias y evaluaciones
  (`refereeEvaluationSummary`, `refereeEvaluations`). Certificaciones como datos de ejemplo. Los nombres del
  directorio `/referees` enlazan a la ficha.
- **Academias**: `/academies` pasa de una página fija a un directorio (6 academias de ejemplo) con filtro por
  inicial, búsqueda y país; `/academies/:id` es la ficha con datos, staff, categorías por edad seleccionables y
  plantilla de cada categoría. Todo marcado como **Datos de ejemplo** hasta que la API tenga academias.
- Traducciones de todo lo nuevo en los 5 idiomas.

### Tests

- 140 archivos / 516 tests en verde.

## 2026-10-03 — Operaciones nuevas del backend (158 → 193)

El backend publicó 35 operaciones nuevas, en buena parte respuesta a
`reports/FAS-peticiones-backend-2026-09-28.pdf`. El cliente las usa todas y sus 200 documentos GraphQL validan
contra el schema real.

### Añadido

- **Cuentas (admin)**: tabla real de cuentas (`users`) filtrable por rol y email, con suspender / reactivar
  (`userSuspend`, `userReactivate`). Sin sesión de la API sigue mostrando las cuentas demo.
- **Vínculo cuenta ↔ ficha**: nuevo panel `AccountLinksAdmin` (`teamLinkUser`, `playerLinkUser`, `coachLinkUser`,
  `refereeLinkUser`). Los dashboards usan la ficha vinculada en el servidor (`myTeams`, `myPlayer`, `myCoach`,
  `myReferee`): `ClubDashboard` y `CoachDashboard` muestran club, perfil y plantilla reales; `PlayerDashboard` y
  `RefereeDashboard` la priorizan sobre el vínculo local.
- **Mi cuenta**: perfil (`myProfileUpdate`), cambio de contraseña (`passwordChange`) y MFA (`setupMfa` →
  `verifyMfaSetup`, `mfaDisable`) con sesión de la API.
- **Convocatorias**: `CallUpsAdmin` pasa de Redux a la API (`squadCallUps` + crear, añadir/quitar jugadores y
  publicar); `NationalSquadPage` muestra la última convocatoria publicada.
- **Búsqueda global**: `SearchPage` usa `search` (jugadores, equipos, entrenadores) y `competitionsSearch`, con
  enlaces a cada ficha. `ClubPage` y `CoachPage` aceptan `?team=` / `?coach=`.
- **Estadísticas**: máximos asistentes (`topAssists`) en `LeaguePage` y `StatsHubPage`; racha real por equipo
  (`teamForm`) en la tabla de `LeaguePage`.
- **Admin**: editar y borrar eventos de partido, evaluaciones arbitrales, planes y categorías; nuevo panel
  `MatchLineupsAdmin` (CRUD de alineaciones por partido). Tipo de evento `ASSIST`.
- Traducciones de las secciones y acciones nuevas en los 5 idiomas.

### Páginas públicas con datos reales

Revisión de todas las páginas públicas contra la API con datos: varias mostraban contenido de demostración
aunque la API ya tenía los datos.

- **Ficha de jugador** (`/player/:id`): club y selección enlazados, capitanía, valor de mercado, edad,
  estadísticas de la temporada actual, títulos (`achievements`), partidos internacionales (`internationalCaps`),
  atributos e historial de partidos real (`playerMatchStatistics` de los últimos partidos de su equipo). Antes el
  encabezado, las estadísticas, el palmarés y el historial eran fijos ("SSC Napoli", 38 partidos…).
- **Directorio de jugadores**: búsqueda por nombre, filtros por posición y club, orden por valor/edad; columnas
  de edad y valor de mercado.
- **Clubes**: `/club` es ahora un directorio de clubes reales; `/club?team=` muestra la ficha real (competición,
  posición, balance, racha, entrenador, valor y edad media de la plantilla, plantilla, partidos y medias). Estadio,
  presidente, fundación, web y equipaciones (la API no los tiene) se muestran en una tarjeta aparte marcada
  como **Datos de ejemplo**.
- **Valor de mercado**: la tendencia (sin histórico en la API) sigue visible en una tarjeta aparte marcada como
  **Datos de ejemplo**, debajo del ranking real.
- **Entrenador**: balance y % de victorias calculados con los partidos de su equipo; trayectoria real
  (`coachHistories`).
- **Valor de mercado**: ranking real (top 20 por `marketValue`).
- **Selección**: selector de selecciones y subtítulo real.
- **Copas nacionales** (`/league/:id` de una copa): cuadro y goleadores reales en vez de la liga de demostración.
- **Portada**: cifras reales (clubes, jugadores, competiciones), competiciones activas enlazadas a su página
  (`competitionPath`) y temporada actual.
- Se vuelven a pedir `dateOfBirth` (jugadores y entrenadores) y `contractUntil`: el backend los cambió a
  `DateOnly` y ya no rompen las consultas.
- Traducciones de todos los textos nuevos en los 5 idiomas.

### Corregido

- **Lista de equipos rota en dev**: `teams` fallaba entero porque 16 equipos tienen `slug` nulo (campo `String!`).
  El cliente ya no pide `slug` (no se usaba) y pide `userId` y `fifaRanking`.
- **Tests intermitentes**: `asyncUtilTimeout` a 3 s (`vitest.setup.js`) y `testTimeout` a 15 s en el proyecto
  `unit`; con la suite en paralelo algunos tests superaban los límites por defecto.

### Configuración local

- Sin `.env`, `VITE_API_URL` cae a `http://localhost:3000/graphql` y todas las páginas muestran la demo. Para
  desarrollo hay que crear `.env.local` (ignorado por git) con `VITE_API_URL=http://fas-dev.site/graphql`
  mientras el HTTPS de dev esté caído (ver `.env.example`).

### Tests

- 139 archivos / 504 tests en verde (antes 125 / 435).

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
