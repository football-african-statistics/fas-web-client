# Integración con la API GraphQL de FAS

> Estado a **28 de septiembre de 2026**. El cliente web usa las **158 operaciones** que expone la API
> (`https://fas-dev.site/graphql`) y sus **165 documentos GraphQL** validan contra el schema real
> (`npm run validate:graphql`).

Índice

1. [Arquitectura y patrones](#1-arquitectura-y-patrones)
2. [Mapa de integración por módulo](#2-mapa-de-integración-por-módulo)
3. [Rutas](#3-rutas)
4. [Panel de administración](#4-panel-de-administración)
5. [Utilidades compartidas](#5-utilidades-compartidas)
6. [Particularidades de la API real](#6-particularidades-de-la-api-real)
7. [Qué sigue en mock y por qué](#7-qué-sigue-en-mock-y-por-qué)
8. [Tests y validación](#8-tests-y-validación)
9. [Cómo añadir una integración nueva](#9-cómo-añadir-una-integración-nueva)

---

## 1. Arquitectura y patrones

### Capas por feature

Cada feature que habla con la API sigue la misma estructura (`src/features/<feature>/`):

| Capa | Archivo | Responsabilidad |
|---|---|---|
| API | `api/<feature>Api.js` | Documentos GraphQL (template strings con fragmentos `*_FIELDS`) y funciones `fetchX / createX / updateX / deleteX` sobre `graphqlRequest`. Sin React. |
| Hooks | `hooks/use<Feature>.js` | Hooks de TanStack Query: `useX`, `useXs`, `useCreateX`… con un objeto de claves (`xKeys`) e invalidación de caché en cada mutation. |
| Admin | `components/<Entidad>Admin.jsx` | Panel CRUD sobre `CrudPanel` (formulario + tabla + paginación + errores). |
| Páginas | `pages/*.jsx` | Vistas públicas o de dashboard que consumen los hooks. |
| Utilidades | `utils/*.js` | Funciones puras de mapeo API → UI (testeadas aparte). |

Reglas:

- Las **lecturas** son públicas (sin `auth`); las **mutations** llevan `{ auth: true }` (Bearer token; la mayoría exige `SUPER_ADMIN`).
- Los **`*Update` reciben solo `input` con el `id` dentro**: `graphqlRequest(X_UPDATE, { input: { id, ...input } }, { auth: true })`.
- Las fechas se envían como ISO completo (`normalizeDates` / `toDateTime` de `src/lib/dateTime.js`).

### Patrón "API-first con fallback"

Las páginas públicas muestran datos reales cuando existen y, si la API aún no tiene datos, mantienen el
contenido de demostración (así la web nunca queda vacía mientras se carga información en dev):

```js
const { competition, stages } = useCompetitionByCode(COMPETITION_CODES.AFCON);
const usingApi = Boolean(competition) && stages.length > 0;
// usingApi ? <datos reales> : <contenido mock existente>
```

Con datos reales se ocultan los elementos de la demo que serían falsos (badges de "Cuartos", "MD 22",
indicador "Live" simulado…).

### Resolución de nombres

Varios read models de la API devuelven solo ids (`teamId`, `playerId`). Se resuelven con listas amplias en
caché, igual que en `ClubPage`:

- `useTeamLookup()` / `usePlayerLookup()` — `src/features/competitions/hooks/useEntityLookup.js`
- `useMatchContext()` — nombres de equipos, estadio y competición de un partido
  (`Match → Fixture → Stage → Competition`), en `src/features/matches/hooks/useMatchContext.js`.

---

## 2. Mapa de integración por módulo

### Competiciones — `src/features/competitions/`

| Operaciones | Uso |
|---|---|
| `seasons`, `season`, `seasonCreate/Update/Delete` | `SeasonsAdmin` |
| `competitions`, `competition`, `competitionCreate/Update/Delete` | `CompetitionsAdmin`, páginas públicas, `CountryPage` |
| `stages`, `stage`, `stageCreate/Update/Delete` | `StagesAdmin`, `CompetitionStages` |
| `standings`, `topScorers`, `topMinutesPlayers`, `cupBracket` | Páginas de competición, `LeaguePage`, `StatsHubPage` |
| `leagueScheduleGenerate`, `cupBracketGenerate`, `hybridGroupsGenerate`, `hybridKnockoutGenerate` | `ScheduleGeneratorAdmin` |

- Hooks compuestos: `useCompetitionByCode(code)` (edición activa más reciente de una competición con página
  propia) y `useLeagueCompetition(competitionId?)` (liga por id, o la primera liga nacional activa de 1.ª división).
- **Convención de códigos** (`COMPETITION_CODES` en `utils/competitionHelpers.js`): las páginas encuentran su
  competición por el código base o con sufijo: `AFCON` / `AFCON-2025`, `CAF-CL`, `CAF-CC`, `CHAN`, `WCQ`.
- `CompetitionStages` pinta cada fase según su tipo: `GROUP` / `ROUND_ROBIN` → tablas (`GroupTable`),
  `KNOCKOUT` → cruces de la ronda en curso (`TieList`).
- Páginas conectadas: `AfconPage`, `WorldCupQualifiersPage`, `CafChampionsLeaguePage`, `CafConfederationPage`,
  `ChanPage` y `LeaguePage` (tabla completa con zonas de ascenso/descenso, goleadores y minutos).

### Partidos — `src/features/matches/`

| Operaciones | Uso |
|---|---|
| `fixtures`, `fixture`, `fixtureCreate/Update/Delete` | `FixturesAdmin` (jornadas) |
| `matches`, `match`, `matchCreate/Update/Delete` | `MatchesPage`, `MatchDetailPage`, `MatchesAdmin`, `ClubPage` |
| `matchEvents`, `matchEvent`, `matchEventCreate` | `MatchDetailPage` (goleadores), `MatchEventsAdmin`, `MatchEventDetailPage` |
| `matchLineups` | `MatchDetailPage` (alineaciones) |
| `teamMatchStatistics`, `teamMatchStatisticUpsert` | `MatchDetailPage`, `MatchStatsAdmin` |
| `playerMatchStatistics`, `playerMatchStatisticUpsert` | `MatchStatsAdmin` |

- Los resultados se cargan editando el partido en `MatchesAdmin` (marcador + `status: FINISHED`); el backend
  recalcula standings y goleadores. Las mutations invalidan `standings` y `topScorers`.
- Los ids de los partidos de ejemplo (`data/fixtures.js`, `mt1`…) siguen mostrando la ficha mock; cualquier
  otro id se busca en la API.
- Helpers puros en `utils/matchHelpers.js`: `toMatchCard`, `sortForTab`, `scorerEvents`/`scorerLines`,
  `statRows`, `teamFixtures`.

### Arbitraje — `src/features/officials/`

| Operaciones | Uso |
|---|---|
| `referees`, `referee`, `refereeCreate/Update/Delete` | `RefereesAdmin`, `RefereesDirectoryPage` |
| `matchRefereeCrew`, `refereeAssign`, `refereeAssignmentRemove`, `refereeCrewPublish` | `RefereeCrewAdmin`, `MatchDetailPage` |
| `refereeEvaluations`, `refereeEvaluationSummary`, `refereeEvaluationCreate` | `RefereeEvaluationsAdmin`, `RefereeDashboard` |
| `refereeMatchHistory` | `RefereeDashboard` (designaciones reales) |

`RefereeDashboard` es API-first: el árbitro vincula su ficha real (ver `myRefereeLink` en §5) y ve perfil,
designaciones, medias y evaluaciones; sin vínculo mantiene las designaciones de ejemplo.

### Entrenadores — `src/features/coaching/`

| Operaciones | Uso |
|---|---|
| `coaches`, `coach`, CRUD | `CoachesAdmin`, `CoachPage` |
| `coachHistories`, `coachHistory`, CRUD | `CoachHistoriesAdmin`, `CoachHistoryDetailPage` |
| `coachTacticalAttributes`, `coachTacticalAttribute`, CRUD | `CoachTacticalAttributesAdmin`, `TacticalAttributeDetailPage` |
| `coachAttributeScores`, `coachAttributeScore`, CRUD | `CoachAttributeScoresAdmin`, `AttributeScoreDetailPage`, `CoachPage` |

### Estadísticas — `src/features/stats/`

| Operaciones | Uso |
|---|---|
| `playerSeasonStats` | `ComparePage`, `PlayerDashboard` |
| `teamSeasonAverages` | `ClubPage` (medias de temporada) |
| `topScorers`, `topMinutesPlayers` | `StatsHubPage` (selector de competición/fase) |

`useCurrentSeason()` elige la temporada activa con fecha de inicio más reciente (`pickCurrentSeason`).

### Equipos y selecciones — `src/features/teams/`

| Operaciones | Uso |
|---|---|
| `teams`, `team`, `featuredTeams`, `featuredTeam` + CRUD | `TeamsAdmin`, `FeaturedTeamsAdmin`, varias páginas |
| `nationalTeamSquad` | `NationalSquadPage` (caps, valor de mercado, capitán, seleccionador, ranking FIFA, historial AFCON) |

`NationalSquadPage` prioriza el read model `nationalTeamSquad`; si viene vacío usa los jugadores con `teamId`
de la selección, y si no hay datos, la plantilla de demostración.

### Usuarios y roles — `src/features/auth/`, `src/features/admin/`

| Operaciones | Uso |
|---|---|
| `roles`, `rolePermissions`, `permissions` | `RolesCatalog` (admin → "Roles & Access") |
| `assignRoleByEmail`, `removeRoleByEmail` | `RoleAssignment` (admin → "User Management") |
| `userExistsByEmail` | `RoleAssignment` y `RegisterPage` (aviso de email ya registrado) |

### Suscripciones — `src/features/checkout/`, `src/features/plans/`

| Operaciones | Uso |
|---|---|
| `subscriptionPlans`, `subscriptionCategories`, `subscriptionPlanCreate`, `subscriptionCategoryCreate` | `PlansAdmin` (antes en Redux) |
| `userSubscriptions`, `userSubscriptionCreate`, `subscriptionRefund` | `SubscriptionsAdmin` (búsqueda por `userId`) |
| `subscriptionProfileUser` | `AccountPage` (suscripción real si hay sesión con token) |
| `subscriptionCheckout`, `paymentStatus` | Flujo de checkout (ya existente) |

### Geografía y gobernanza

Sin cambios funcionales salvo la corrección de los `*Update` (§6) y `CountryPage`, que ahora muestra las
divisiones reales del país (`competitions(countryCode, international: false)`) separadas en masculinas y
femeninas, enlazadas a `/league/:id`.

---

## 3. Rutas

Rutas públicas añadidas hoy (todas dentro del `Shell`):

| Ruta | Página |
|---|---|
| `/league/:competitionId` | `LeaguePage` de una liga concreta (`/league` = primera liga nacional activa) |
| `/national-squad/:teamId` | `NationalSquadPage` de una selección concreta |
| `/coach-history/:id` | `CoachHistoryDetailPage` |
| `/coach-scores/:id` | `AttributeScoreDetailPage` |
| `/tactical-attributes/:id` | `TacticalAttributeDetailPage` |
| `/match-event/:id` | `MatchEventDetailPage` |

`/match/:id` ya existía y ahora resuelve partidos reales de la API.

---

## 4. Panel de administración

`/internal/control` (`AdminDashboard`) — secciones añadidas, en orden, y su entrada en el menú lateral
(`src/features/dashboard/config/dashboardNav.js`):

| Sección (`id`) | Componente | Notas |
|---|---|---|
| `seasons` | `SeasonsAdmin` | CRUD |
| `competitions` | `CompetitionsAdmin` | CRUD; sin país = internacional |
| `stages` | `StagesAdmin` | CRUD; zonas de ascenso/descenso |
| `scheduleGenerator` | `ScheduleGeneratorAdmin` | Liga, copa (1 o 2 partidos), híbrida (grupos + eliminatoria) |
| `fixtures` | `FixturesAdmin` | CRUD de jornadas |
| `matches` | `MatchesAdmin` | CRUD + carga de resultados |
| `matchEvents` | `MatchEventsAdmin` | Solo alta (la API no tiene update/delete) |
| `matchStats` / `playerMatchStats` | `MatchStatsAdmin` | Upsert por equipo y por jugador |
| `refereeCrew` | `RefereeCrewAdmin` | Asignar, quitar y publicar la terna |
| `refereeEvaluations` | `RefereeEvaluationsAdmin` | Solo alta + medias |
| `planCategories` / `plans` | `PlansAdmin` | Solo alta (la API no tiene update/delete) |
| `subscriptions` | `SubscriptionsAdmin` | Por `userId`: alta manual y reembolso |
| `users` | `RoleAssignment` | Debajo de la tabla de cuentas demo |
| `roles` | `RolesCatalog` | Sustituye el recuento de cuentas mock |

La entrada de menú `matchRecords` (apuntaba a una sección inexistente) se sustituyó por las secciones reales.
Los textos de sección están traducidos en los 5 idiomas (`src/i18n/locales/*.js`, claves `sections.*`,
`actions.*` y `comp.*`).

---

## 5. Utilidades compartidas

| Archivo | Qué es |
|---|---|
| `src/lib/dateTime.js` | `toDateTime`, `normalizeDates`, `toDateInput`, `toDateTimeInput`, `splitDateTime`. Sustituye las copias que había en `playersApi` y `competitionsApi`. |
| `src/lib/entityLink.js` | `createEntityLink(storageKey)`: vínculo cuenta ↔ entidad real guardado por email en `localStorage`. |
| `src/lib/myPlayerLink.js` | Ahora usa `createEntityLink` (misma API pública que antes). |
| `src/lib/myRefereeLink.js` | Vínculo del árbitro con su ficha real. |
| `src/components/molecules/RecordDetail.jsx` | Esqueleto de páginas de detalle: miga de pan, hero, carga, "no encontrado" y ficha de datos. |
| `src/features/locations/components/CrudPanel.jsx` | Ampliado (compatible): `onDelete` opcional (sin él no hay "Remove"), `toolbar` (p. ej. selector de partido) y `headerActions`. La columna *Actions* se oculta si no hay acciones. |
| `src/features/matches/components/MatchPicker.jsx` | Selector de partido para los paneles "por partido". |
| `src/test/graphqlMock.js` | Helper de tests: `mockGraphqlByOperation(graphqlRequest, { OperationName: data })` y `list(items)`. |
| `scripts/validate-graphql.mjs` | Validador de documentos contra el schema real (`npm run validate:graphql`). |

---

## 6. Particularidades de la API real

La documentación publicada (`https://fas-dev.site/docs/`) **no es fiable como fuente de verdad**; usar la
introspección del endpoint (`npm run validate:graphql`).

- **`*Update` solo reciben `input`** (con `id: String!` dentro). Se corrigieron **13 mutations** que enviaban el
  `id` aparte y fallaban: equipos, destacados, jugadores, entrenadores (+ historial, atributos y valoraciones),
  países, ciudades, estadios, confederaciones, federaciones y asociaciones. Editar esas entidades desde el
  admin no funcionaba antes de este cambio.
- **`permissions` no admite argumentos** (catálogo completo). `fetchPermissions(role)` usaba
  `permissions(role:)` y fallaba; ahora usa `rolePermissions(roleCode)`.
- Operaciones **en la API pero no documentadas**: `playerSeasonStats`, `playerMatchStatistics`,
  `playerMatchStatisticUpsert` (ya integradas). **Documentada pero no disponible**: `matchLineupSetMinutes`.
- **Sin filtros por padre** en `stages`, `fixtures`, `matchEvents`…: se piden páginas amplias (hasta 200–1000)
  y se filtra en cliente.
- `nationalTeamSquad` devuelve `BAD_REQUEST` si el equipo no tiene `isNationalTeam = true` (en dev ninguno lo tiene).
- Registros antiguos con `dateOfBirth` / `contractUntil` en formato `"YYYY-MM-DD"` rompen el scalar `DateTime`:
  por eso `playersApi` y `coachingApi` no piden esos campos.
- `CreateUserSubscriptionInput` usa `String` para las fechas (el resto, `DateTime`).
- Valores cerrados como `String` (según los docs): `status` de partido `SCHEDULED | LIVE | FINISHED | POSTPONED | CANCELLED`,
  `eventType` `GOAL | PENALTY | OWN_GOAL | YELLOW_CARD | RED_CARD | SUBSTITUTION`, `stageType`
  `ROUND_ROBIN | GROUP | KNOCKOUT`, `competitionType` `LEAGUE | CUP | HYBRID`, roles arbitrales
  `MAIN | ASSISTANT_1 | ASSISTANT_2 | FOURTH_OFFICIAL | VAR | AVAR`.

---

## 7. Qué sigue en mock y por qué

Todo lo que sigue siendo de demostración depende de algo que la API no ofrece todavía. La lista completa de
peticiones está en [`reports/FAS-peticiones-backend-2026-09-28.pdf`](reports/FAS-peticiones-backend-2026-09-28.pdf).

| Vista / función | Falta en la API |
|---|---|
| Noticias, FAS TV, multimedia y moderación | Entidades de noticias y medios |
| Transferencias, valor de mercado | Entidad de transferencias; valor por jugador |
| Mensajes, ofertas, favoritos, notificaciones | Mensajería; GraphQL Subscriptions (tiempo real) |
| Agentes, academias (directorios y dashboards) | Entidades de agente y academia |
| Plantillas de los dashboards de club, entrenador y agente | Relación cuenta ↔ club/entidad |
| Convocatorias (`CallUpsAdmin`) | Mutation para publicar convocatorias |
| Tabla de cuentas del admin | Listado de usuarios |
| Perfil y seguridad en "Mi cuenta" | Mutations de perfil, contraseña y MFA |
| Búsqueda global, recálculo de estadísticas | Búsqueda transversal; mutation de recálculo |
| Secciones "Leagues" y "Clubs" del admin | Siguen en Redux porque los dashboards de club y entrenador aún las leen; duplican a Competiciones y Equipos |

---

## 8. Tests y validación

```bash
npm test                  # 125 archivos · 435 tests (unit)
npm run lint
npm run build
npm run validate:graphql  # 165/165 documentos válidos contra el schema real
```

- Tests de API: mockean `graphqlRequest` y comprueban variables, `auth` y la forma `{ input: { id, … } }`.
- Tests de páginas/paneles: `mockGraphqlByOperation` responde por nombre de operación; cada página cubre el
  fallback mock y el camino con datos de la API.
- Estado de los datos en dev (28/09/2026): 0 competiciones, 0 partidos, 0 árbitros, 8 equipos, 1 jugador. Las
  páginas públicas se ven con el contenido de demostración hasta que se carguen datos.

---

## 9. Cómo añadir una integración nueva

1. Comprobar la firma real de la operación (introspección o `npm run validate:graphql` tras escribirla).
2. Añadir el documento y la función en `api/<feature>Api.js` (lecturas sin `auth`, mutations con `auth: true`,
   `*Update` con el `id` dentro de `input`, fechas con `normalizeDates`).
3. Añadir el hook en `hooks/use<Feature>.js` con su clave de caché e invalidaciones.
4. UI: panel con `CrudPanel` para el admin (registrar sección en `AdminDashboard` + `dashboardNav` + i18n) y/o
   página pública API-first con fallback.
5. Tests: API (`*.test.js`) y página/panel con `mockGraphqlByOperation`.
6. `npm test && npm run lint && npm run validate:graphql`.
