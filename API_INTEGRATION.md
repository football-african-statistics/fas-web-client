# Integración con la API GraphQL de FAS

> Estado a **25 de noviembre de 2026**. La API (`https://api.fas-dev.site/graphql`, antes `fas-dev.site`) expone
> **210 operaciones** (83 consultas + 127 mutations, sin suscripciones) y su documentación
> (`https://api.fas-dev.site/docs/`) coincide con el schema. El cliente usa **207**: faltan `mediaAsset` y
> `continent` (por id; ninguna página los necesita) y `mediaAssetPlaybackTicket` (el reproductor usa
> `mediaAssetHlsPackage`). **216 de 217 documentos** validan (`pnpm validate:graphql`); el que falla es
> `refreshToken`, que el backend aún no ha publicado.
>
> **Datos de la API en el menú principal (desde el 25/11/2026, `src/features/apiData/`):** las páginas
> `/country/…` (país, liga, club, jugador, partido, entrenador de club) **combinan** lo estático (Wikipedia/ESPN)
> con lo de la API, con los mismos componentes:
>
> - `api/apiDataApi.js`: competiciones del país, partidos por competición, clasificación, jugadores por
>   equipo, entrenadores, estadios y eventos, **con las relaciones anidadas** (`homeTeam`, `team`, `player`…):
>   no se descargan listas completas para poner nombres.
> - `data/convert.js`: pasa todo a la forma de los datos estáticos (ligas `api-<id>`, `standings.json`,
>   `matches.json`, `squads/<iso>.json`, `leaguePlayers.json`).
> - `data/apiRegistry.js` (sin red, seguro en los scripts de Node) guarda lo cargado; `leaguesFor`, `findClub`,
>   `clubMatchesFrom`, `loadCountrySquads`, `useLeaguePlayers` y `playerValue` lo leen. `standingsForLeague` /
>   `matchesForLeague` sustituyen a las comprobaciones `standings.league === league.id`.
> - `hooks/useApiCountry(iso)`: lo llaman las páginas `/country/…` para cargar el país.
> - `components/ApiEntityRoute.jsx`: `/club?team=`, `/player/:id`, `/league/:id`, `/match/:id` y
>   `/national-squad/:id` redirigen a la página nueva (o a `/national-teams/:iso`, `/international/afcon`…);
>   si no se encuentra, queda la página antigua.
> - Ligas (`LEAGUE`/`HYBRID`) y, detrás, copas (`CUP`, con `cup: true` y etiqueta "Copa"). Una liga que exista en
>   ambas fuentes aparece dos veces (la de Wikipedia y la de la API).
> - Entrenadores de la API (`coaches[clubSlug]`, forma de clubCoaches.json) en `/coaches/:iso/:club`; `/coach?coach=`
>   redirige allí. Fotos (`imageUrl`) en `playerPhotoUrl`.
> - Listados con datos combinados y el mismo diseño: `/player` (FasPlayersDirectory), `/club` (ClubsByCountry),
>   `/matches` (`matches/data/allCompetitionMatches.js`), `/stats` (LeagueLeaders) y `/compare` (useValuedPlayers).
> - Antes de cargar un país se pide una vez la lista de países con competiciones en la API (no 54 consultas).
> - Interruptor: `VITE_API_DATA=off` → solo estáticos (y las rutas antiguas sin redirigir).
>
> **Desarrollo local:** sin `.env.local` el cliente llama a `localhost:3000` y todo cae a la demo. Desde el
> 24/11/2026 la API de dev está en `https://api.fas-dev.site/graphql` (ver README).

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
| `topAssists`, `teamForm` | `LeaguePage` (máximos asistentes y racha real por equipo), `StatsHubPage` |
| `competitionsSearch` | `SearchPage` |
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
| `matchEvents`, `matchEvent`, `matchEventCreate/Update/Delete` | `MatchDetailPage` (goleadores), `MatchEventsAdmin`, `MatchEventDetailPage` |
| `matchLineups`, `matchLineupCreate/Update/Delete` | `MatchDetailPage` (alineaciones), `MatchLineupsAdmin` |
| `teamMatchStatistics`, `teamMatchStatisticUpsert` | `MatchDetailPage`, `MatchStatsAdmin` |
| `playerMatchStatistics`, `playerMatchStatisticUpsert` | `MatchStatsAdmin`, `PlayerPage` (historial: `usePlayerMatchLog`) |

- Los resultados se cargan editando el partido en `MatchesAdmin` (marcador + `status: FINISHED`); el backend
  recalcula standings y goleadores. Las mutations invalidan `standings` y `topScorers`.
- Los ids de los partidos de ejemplo (`data/fixtures.js`, `mt1`…) siguen mostrando la ficha mock; cualquier
  otro id se busca en la API.
- Helpers puros en `utils/matchHelpers.js`: `toMatchCard`, `sortForTab`, `scorerEvents`/`scorerLines`,
  `statRows`, `teamFixtures`.

### Arbitraje — `src/features/officials/`

| Operaciones | Uso |
|---|---|
| `referees`, `referee`, `refereeCreate/Update/Delete` | `RefereesAdmin`, `RefereesDirectoryPage`, `RefereeDetailPage` |
| `matchRefereeCrew`, `refereeAssign`, `refereeAssignmentRemove`, `refereeCrewPublish` | `RefereeCrewAdmin`, `MatchDetailPage` |
| `refereeEvaluations`, `refereeEvaluationSummary`, `refereeEvaluationCreate/Update/Delete` | `RefereeEvaluationsAdmin`, `RefereeDashboard`, `RefereeDetailPage` |
| `refereeMatchHistory` | `RefereeDashboard` (designaciones reales), `RefereeDetailPage` (partidos dirigidos) |
| `myReferee`, `refereeLinkUser` | `RefereeDashboard`, `AccountLinksAdmin` |

`RefereeDashboard` es API-first: usa la ficha que el admin vinculó a la cuenta (`myReferee`) o, si no hay,
la que el árbitro eligió en el cliente (`myRefereeLink`, §5); con ella ve perfil, designaciones, medias y
evaluaciones. Sin ninguna, mantiene las designaciones de ejemplo.

`RefereeDetailPage` (`/referees/:id`) es la ficha pública: perfil, partidos dirigidos (enlazados a
`/match/:id`), medias y lista de evaluaciones. Las certificaciones no existen en la API y van en una tarjeta
aparte con el badge **Datos de ejemplo**. Con un id de árbitro demo (store) muestra su ficha demo.

### Entrenadores — `src/features/coaching/`

| Operaciones | Uso |
|---|---|
| `coaches`, `coach`, CRUD | `CoachesAdmin`, `CoachPage` |
| `coachHistories`, `coachHistory`, CRUD | `CoachHistoriesAdmin`, `CoachHistoryDetailPage` |
| `coachTacticalAttributes`, `coachTacticalAttribute`, CRUD | `CoachTacticalAttributesAdmin`, `TacticalAttributeDetailPage` |
| `coachAttributeScores`, `coachAttributeScore`, CRUD | `CoachAttributeScoresAdmin`, `AttributeScoreDetailPage`, `CoachPage` |
| `myCoach`, `coachLinkUser` | `CoachDashboard` (perfil y plantilla de su equipo), `AccountLinksAdmin` |

### Estadísticas — `src/features/stats/`

| Operaciones | Uso |
|---|---|
| `playerSeasonStats` | `ComparePage`, `PlayerDashboard`, `PlayerPage` (totales de la temporada actual) |
| `teamSeasonAverages` | `ClubPage` (medias de temporada) |
| `topScorers`, `topAssists`, `topMinutesPlayers` | `StatsHubPage` (selector de competición/fase) |

`useCurrentSeason()` elige la temporada activa con fecha de inicio más reciente (`pickCurrentSeason`).

### Equipos y selecciones — `src/features/teams/`

| Operaciones | Uso |
|---|---|
| `teams`, `team`, `featuredTeams`, `featuredTeam` + CRUD | `TeamsAdmin`, `FeaturedTeamsAdmin`, `ClubPage` (directorio y ficha), `StatsCard`, varias páginas |
| `nationalTeamSquad` | `NationalSquadPage` (caps, valor de mercado, capitán, seleccionador, ranking FIFA, historial AFCON) |
| `myTeams`, `teamLinkUser` | `ClubDashboard` (club y plantilla reales), `AccountLinksAdmin` |
| `squadCallUps`, `squadCallUp`, `squadCallUpCreate/AddPlayer/RemovePlayer/Publish` | `CallUpsAdmin` (antes en Redux), `NationalSquadPage` (última convocatoria publicada) — `src/features/squads/` |
| `search` | `SearchPage` (jugadores, equipos y entrenadores) — `src/features/search/` |

`NationalSquadPage` prioriza el read model `nationalTeamSquad`; si viene vacío usa los jugadores con `teamId`
de la selección, y si no hay datos, la plantilla de demostración.

### Jugadores — `src/features/players/`, `src/features/player/`

| Operaciones | Uso |
|---|---|
| `players` | `PlayersListPage` (búsqueda, filtros por posición y club, orden por valor/edad), `ClubPage`, `MarketValuePage` (top 20 por `marketValue`), `StatsCard` |
| `player` (con `internationalCaps`, `achievements`, `attributeScores`) | `PlayerPage` |
| `playerCreate/Update/Delete` | `PlayersAdmin` |

`PlayerPage` es 100 % API: club y selección (deducida del último cap) enlazados, capitanía, valor, edad,
totales de temporada, títulos y caps (deduplicados: la API los devuelve repetidos), atributos e historial de
los últimos 10 partidos de su equipo. Los campos de lista incluyen `dateOfBirth`, `marketValue`,
`isCaptain` e `imageUrl`; el detalle añade caps, títulos y atributos.

### Páginas públicas API-first

| Página | Datos reales | Demo solo si… |
|---|---|---|
| `ClubPage` `/club` | Directorio de clubes (sin selecciones): federación, nº de jugadores, valor | no hay equipos |
| `ClubPage` `/club?team=` | Competición y posición (Match → Fixture → Stage), balance, racha (`teamForm`), entrenador (`currentTeamId`), edad media, nacionalidades, valor, plantilla, partidos, medias | Presidente, fundación, estadio, aforo, dirección, web y equipaciones: valores de ejemplo dentro de "Detalles del club", marcados con * y nota al pie (la API no los tiene) |
| `CoachPage` `/coach?coach=` | Perfil, balance y % de victorias con los partidos de su equipo, trayectoria (`coachHistories`), atributos | no hay entrenadores |
| `LeaguePage` `/league/:id` | Liga: tabla, racha, goleadores, asistentes, minutos. Copa/híbrida sin página propia: fases (`CompetitionStages`) y goleadores | no hay liga |
| `NationalSquadPage` | Selector de selecciones, plantilla, última convocatoria publicada | no hay selecciones |
| `MarketValuePage` | Top 20 por `marketValue`; la tendencia va en una tarjeta aparte con badge **Datos de ejemplo** (la API no guarda histórico) | ningún jugador tiene valor |
| Portada (`StatsCard`, `LiveCompetitions`, `Sidebar`) | Totales de clubes/jugadores/competiciones, competiciones activas (`competitionPath`), temporada actual | API vacía |

### Usuarios y roles — `src/features/auth/`, `src/features/admin/`

| Operaciones | Uso |
|---|---|
| `roles`, `rolePermissions`, `permissions` | `RolesCatalog` (admin → "Roles & Access") |
| `assignRoleByEmail`, `removeRoleByEmail` | `RoleAssignment` (admin → "User Management") |
| `userExistsByEmail` | `RoleAssignment` y `RegisterPage` (aviso de email ya registrado) |
| `users`, `userSuspend`, `userReactivate` | `UsersTable` (admin → "User Management"; cuentas demo sin sesión de la API) |
| `myProfileUpdate`, `passwordChange`, `setupMfa`, `verifyMfaSetup`, `mfaDisable` | `AccountPage` (con sesión de la API) |
| `myPlayer`, `playerLinkUser` | `PlayerDashboard`, `AccountLinksAdmin` |

Los `*LinkUser` vinculan una ficha (equipo, jugador, entrenador, árbitro) a una cuenta por su `userId`
(`UserAccount.id` de `users`); `userId: null` desvincula. Los paneles usan primero el vínculo del servidor
(`my*`) y, si no hay, el vínculo local de §5.
### Suscripciones — `src/features/checkout/`, `src/features/plans/`

| Operaciones | Uso |
|---|---|
| `subscriptionPlans`, `subscriptionCategories` + `Create/Update/Delete` de ambos | `PlansAdmin` (antes en Redux) |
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
| `/league/:competitionId` | `LeaguePage` de una liga concreta (`/league` sin id redirige a `/leagues` desde el 2026-10-05) |
| `/national-squad/:teamId` | `NationalSquadPage` de una selección concreta (`/national-squad` sin id redirige a `/national-teams`) |
| `/coach-history/:id` | `CoachHistoryDetailPage` |
| `/coach-scores/:id` | `AttributeScoreDetailPage` |
| `/tactical-attributes/:id` | `TacticalAttributeDetailPage` |
| `/match-event/:id` | `MatchEventDetailPage` |

`/match/:id` ya existía y ahora resuelve partidos reales de la API.

Listados por país (4/10), todos con `?country=<ISO>`: `/leagues` (LeaguesDirectoryPage), `/coaches`
(CoachesDirectoryPage), `/club`, `/player`, `/referees`, `/agents`, `/academies` y `/women`. Combinan lo que
hay en la API con `countryLeagues.js` y `data/squads/`; lo que no hay se muestra como pendiente.

Parámetros añadidos el 3/10 (enlaces desde búsqueda, liga, jugador y directorios):

| Ruta | Página |
|---|---|
| `/club` | Directorio de clubes reales |
| `/club?team=<id>` | Ficha real de un club |
| `/coach?coach=<id>` | Ficha de un entrenador concreto (sin parámetro, el primero) |
| `/search?q=` | Búsqueda global (`search` + `competitionsSearch`) |

Añadidas el 4/10:

| Ruta | Página |
|---|---|
| `/referees/:id` | `RefereeDetailPage`: ficha pública de un árbitro (API-first) |
| `/academies` | `AcademiesPage`: directorio de academias con filtro por inicial, búsqueda y país (datos de ejemplo) |
| `/academies/:id` | `AcademyDetailPage`: ficha de academia con categorías seleccionables, staff y plantilla (datos de ejemplo) |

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
| `matchEvents` | `MatchEventsAdmin` | CRUD |
| `matchLineups` | `MatchLineupsAdmin` | CRUD por partido; `playerName` para jugadores sin ficha |
| `matchStats` / `playerMatchStats` | `MatchStatsAdmin` | Upsert por equipo y por jugador |
| `refereeCrew` | `RefereeCrewAdmin` | Asignar, quitar y publicar la terna |
| `refereeEvaluations` | `RefereeEvaluationsAdmin` | CRUD + medias |
| `squads` | `CallUpsAdmin` | Por selección: alta, jugadores y publicación (la API no edita ni borra la convocatoria) |
| `planCategories` / `plans` | `PlansAdmin` | CRUD |
| `subscriptions` | `SubscriptionsAdmin` | Por `userId`: alta manual y reembolso |
| `users` | `UsersTable` + `RoleAssignment` | Cuentas reales filtrables por rol/email, suspender y reactivar |
| `accountLinks` | `AccountLinksAdmin` | Vincular/desvincular fichas con cuentas |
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
| `scripts/validate-graphql.mjs` | Validador de documentos contra el schema real (`pnpm validate:graphql`). Acepta `GRAPHQL_URL` (por defecto `https://api.fas-dev.site/graphql`). |
| `src/lib/entityFormat.js` | `formatValue` (valor de mercado: `8000000` → `€8M`), además de `fullName`, `ageFromDob`, `positionGroup`… |
| `src/features/competitions/utils/competitionHelpers.js` | `competitionPath(competition)`: página propia (AFCON, CAF CL/CC, CHAN, WCQ) o `/league/:id`. |
| `src/features/matches/hooks/useMatches.js` | `usePlayerMatchLog(playerId, teamId)`: historial de un jugador a partir de `playerMatchStatistics` de los últimos partidos de su equipo (la API no tiene consulta por jugador). |
| `src/features/squads/`, `src/features/search/` | Módulos nuevos (API + hooks) de convocatorias y búsqueda global. |
| `src/features/admin/components/UsersTable.jsx`, `AccountLinksAdmin.jsx` | Cuentas reales y vínculos cuenta ↔ ficha. |

---

## 6. Particularidades de la API real

La documentación publicada (`https://api.fas-dev.site/docs/`) **no es fiable como fuente de verdad** (el 24/11/2026 sí coincidía con el schema); usar la
introspección del endpoint (`pnpm validate:graphql`).

- **`*Update` solo reciben `input`** (con `id: String!` dentro). Se corrigieron **13 mutations** que enviaban el
  `id` aparte y fallaban: equipos, destacados, jugadores, entrenadores (+ historial, atributos y valoraciones),
  países, ciudades, estadios, confederaciones, federaciones y asociaciones. Editar esas entidades desde el
  admin no funcionaba antes de este cambio.
- **`permissions` no admite argumentos** (catálogo completo). `fetchPermissions(role)` usaba
  `permissions(role:)` y fallaba; ahora usa `rolePermissions(roleCode)`.
- Operaciones **en la API pero no documentadas**: `playerSeasonStats`, `playerMatchStatistics`,
  `playerMatchStatisticUpsert` (ya integradas). **Documentada pero no disponible**: `matchLineupSetMinutes`.
- **Filtros por padre** (desde nov. 2026): `matches(teamId, competitionId, stageId, fixtureId, status,
  dateFrom, dateTo)`, `stages(competitionId)`, `fixtures(stageId)`, `matchEvents(matchId)`,
  `coachHistories(coachId)`, `players(teamId, nationality, position)`, `teams(federationId, isNationalTeam)`,
  `referees(federationId, nationality)`. El cliente usa los de `matches` (club, entrenador, historial del
  jugador); el resto sigue con páginas amplias y filtro en cliente. **`matchEvents(matchId:)` responde
  `BAD_REQUEST`** con cualquier límite: no usarlo hasta que el backend lo arregle.
- **Relaciones anidadas** (desde el 25/11/2026): `Standing.team`, `TopScorer/TopAssist/TopMinutesPlayer.player/team`,
  `BracketTie.homeTeam/awayTeam` y `RefereeMatchHistory.homeTeam/awayTeam` se piden en la misma consulta;
  `LeaguePage`, `StatsHubPage`, `CompetitionStages` y las páginas de árbitro ya no descargan las listas de
  equipos/jugadores. Siguen con `useTeamLookup`/`usePlayerLookup` `useMatchContext` y los eventos y
  alineaciones (la API no anida jugador en `MatchEventType` ni en `MatchLineupType`).
- **`stages(competitionId:)`, `fixtures(stageId:)` y `matchEvents(matchId:)` responden `BAD_REQUEST`**: se
  piden enteros y se filtran en el cliente. `matches(competitionId|stageId|fixtureId|teamId)` y
  `players(teamId)` sí funcionan.
- **`continentMap`** devuelve cada país **dos veces** y los mismos contadores de relleno (100 clubes / 200
  jugadores / 5 divisiones) en los 54: `useAfricaCountries` los ignora (`hasRealCounters`).
- Los **errores** incluyen el `stacktrace` del servidor en `extensions`.
- Los **partidos del seed no traen `stadiumId`**: la ficha de club usa el estadio más repetido como local
  cuando lo haya; mientras tanto, el de ejemplo.
- `fifaRanking` de las selecciones del seed no es real (NG 28 / GH 61 / CM 42 frente a 26 / 65 / 43): la
  cabecera de país usa primero el de Wikipedia.
- `nationalTeamSquad` devuelve `BAD_REQUEST` si el equipo no tiene `isNationalTeam = true`.
- `users` devuelve `{ items, total, page, limit }` (sin `meta`, a diferencia del resto de listados) y no
  incluye el estado de la cuenta: el admin ofrece suspender y reactivar siempre.
- `teamForm.form` va del partido más reciente al más antiguo.
- `myProfileUpdate`, `passwordChange` y `mfaDisable` reciben el **accessToken** dentro del `input` (además del
  idToken como Bearer).
- 3/10/2026: `teams` fallaba entero si se pedía `slug` y `countries` fallaba en el servidor. **Desde nov. 2026
  ambos funcionan** (los 11 equipos tienen slug; `countries` devuelve los 54 países). El cliente aún no pide
  `slug`.
- `dateOfBirth` / `contractUntil` son `DateOnly` (`"YYYY-MM-DD"`) desde el 3/10/2026 y se vuelven a pedir. En
  los inputs siguen siendo `String`.
- Datos de dev (3/10): los equipos del seed apuntan a federaciones que no existen (`…f00000000001`), por eso la
  federación sale "—"; hay caps/títulos duplicados y un árbitro duplicado (el cliente deduplica caps y títulos).
- `CreateUserSubscriptionInput` usa `String` para las fechas (el resto, `DateTime`).
- Valores cerrados como `String` (según los docs): `status` de partido `SCHEDULED | LIVE | FINISHED | POSTPONED | CANCELLED`,
  `eventType` `GOAL | PENALTY | OWN_GOAL | YELLOW_CARD | RED_CARD | SUBSTITUTION | ASSIST`, `stageType`
  `ROUND_ROBIN | GROUP | KNOCKOUT`, `competitionType` `LEAGUE | CUP | HYBRID`, roles arbitrales
  `MAIN | ASSISTANT_1 | ASSISTANT_2 | FOURTH_OFFICIAL | VAR | AVAR`.

---

## 7. Qué sigue en mock y por qué

> En local, sin `.env.local` (`VITE_API_URL`), el cliente llama a `localhost:3000` y **todo** cae a la demo.

Páginas públicas que ya son API-first con contenido de demostración solo como respaldo: jugador, directorio de
jugadores, clubes (directorio + ficha), entrenador, valor de mercado, selección, ligas y copas, estadísticas,
árbitros y portada (cifras y competiciones). `CountryPage` y el mapa toman de la API nombre, slug y bandera de
los 54 países (`continentMap`), pero sus contadores no (son relleno); la cabecera del país usa el palmarés real
de la selección (`nationalTeams.json`: CAN, Mundiales, ranking FIFA, primer partido) y sus academias.

Desde el 25/11/2026 las fichas de la API reutilizan además: `MediaGallery` (fotos y vídeos aprobados de la
entidad; oculta si no hay) en club, jugador, entrenador, árbitro, partido y liga; `RelatedNews` (noticias de la
redacción con `relatedEntityType/Id`) en club, jugador, partido y liga; y la ☆ de favoritos en club, jugador y
entrenador.

Todo lo que sigue siendo de demostración depende de algo que la API no ofrece todavía, y **se sigue mostrando
con datos de ejemplo** hasta que el backend lo tenga: primero datos públicos reales (Wikipedia, Wikidata, ESPN) y,
si no hay fuente, datos generados deterministas por entidad. Desde el 2026-10-04 la web **no los etiqueta** (sin
badge "Datos de ejemplo", asteriscos ni notas): qué valores son generados se documenta en el código (campo `mock`
o `demo`), en el CHANGELOG y en el README de cada carpeta de `scripts/`, para sustituirlos cuando la API los tenga. La lista completa de
peticiones está en [`reports/FAS-peticiones-backend-2026-09-28.pdf`](reports/FAS-peticiones-backend-2026-09-28.pdf).

| Vista / función | Falta en la API |
|---|---|
| FAS TV | Vídeos propios en la API (`mediaAssets` está vacío). Mientras tanto, vídeos públicos de YouTube (`pnpm data:videos`). Las **noticias** ya van contra la API (24/11/2026): `news` / `newsItem` en `/news`, `/news/:id` y el buscador; `newsCreate` / `newsUpdate` / `newsDelete` en el admin. Junto a ellas siguen las generadas con hechos reales (`src/features/news/data/generatedNews.js`). |
| Transferencias; tendencia del valor de mercado | Entidad de transferencias; histórico de `marketValue`. Mientras tanto: `/transfers` reúne los traspasos de las fichas de jugador (trayectorias de Wikipedia, importes generados) y `/market-value` usa los valores generados de las plantillas y de los convocados en el extranjero; si la API tiene jugadores con `marketValue`, su ranking va primero |
| Jugadores en el extranjero (`/abroad`, ficha `/national-teams/:iso/player/:slug`) | Relación jugador ↔ liga extranjera. Mientras tanto: convocados reales de las selecciones cuyo club juega fuera de África (`src/features/abroad/data/`, banderas con `pnpm data:abroad`) |
| Competiciones internacionales (`/international`, `/international/:code`) | Ediciones, grupos, partidos y árbitros de AFCON, CHAN, WAFCON, clasificaciones y CAF CL/CC. Mientras tanto: ESPN (`src/features/competitions/data/international.json`, `pnpm data:international`); si la API tiene la edición con sus fases, se muestran en el Resumen |
| Ámbito FIFA / CAF de los árbitros | Designaciones arbitrales. Mientras tanto: árbitro de cada partido en ESPN cruzado con la lista FIFA (`cafAppointments.json`) |
| Directorio de jugadores (`/player`) sin jugadores en la API | Mientras la API devuelva 0 jugadores, se muestran los de FAS (plantillas de liga y convocados en el extranjero) |
| Club: fundación, presidente, web, equipaciones (estadio y aforo, si sus partidos traen `stadiumId`) | Campos en `TeamType`; los partidos del seed no traen `stadiumId` |
| Contadores de clubes / jugadores / divisiones por país (mapa) | `continentMap` devuelve relleno (100/200/5 en todos): se usan los locales |
| Clubes de cada país con entrenador y plantilla (`CountryClubPage`, `/country/:slug/club/:club`) | Clubes, jugadores y entrenadores por país. Mientras tanto: `src/features/country/data/squads/<iso>.json`, generado con `pnpm data:squads` (Wikipedia) |
| Ligas y equipos de cada país (`CountryPage`: divisiones; `CountryLeaguePage`, `/country/:slug/league/:league`: equipos por liga) | Competiciones por país con equipos vinculados. Mientras tanto: `src/features/country/data/countryLeagues.js` (54 países, fuente Wikipedia) |
| Mensajes, ofertas, favoritos, notificaciones | Mensajería; GraphQL Subscriptions (tiempo real) |
| Academias (directorio y ficha) | Entidad academia. Mientras tanto: 34 academias reales de Wikipedia en `src/features/academies/data/academies.json` (`pnpm data:academies`) |
| Árbitros internacionales de cada país (`/referees`) | Árbitros por federación. Mientras tanto: lista FIFA 2026 en `src/features/directories/data/fifaReferees.json` (`pnpm data:referees`) |
| Selecciones nacionales por país (`/national-teams`, tarjeta de la página de país) | Ficha y convocatoria de cada selección. Mientras tanto: `src/features/nationalTeams/data/` (Wikipedia, `pnpm data:national-teams`); `/national-squad/:teamId` sigue mostrando las selecciones de la API |
| Clasificaciones de las ligas nacionales (`/country/:slug/league/:league`, `/leagues`) | Competición, fase y standings de cada país. Mientras tanto: tablas de Wikipedia de 38 países en `src/features/country/data/standings.json` (`pnpm data:standings`); las competiciones que ya están en la API siguen en `/league/:id` |
| Goleadores, calendario y resultados de las ligas nacionales (`/country/:slug/league/:league` y `/…/:section`) | Partidos y estadísticas por competición. Mientras tanto: ESPN (`src/features/country/data/matches.json`, `pnpm data:matches`, 7 ligas) y goleadores de Wikipedia (`standings.json`) |
| Escudos de los clubes de las ligas nacionales | Logo de cada equipo. Mientras tanto: 391 escudos de Wikipedia en `public/crests/` + metadatos/atribución en `src/features/country/data/clubCrests.json` (`pnpm data:crests`; la mayoría son logos no libres usados con atribución) |
| Agentes (directorio y dashboards) | Entidad agente. Sin fuente pública reutilizable: enlace al registro oficial de FIFA |
| Fichajes, analítica, historial de partidos y facturación de los dashboards de club, entrenador y jugador | Transferencias, facturas y partidos por equipo/jugador |
| Búsqueda de países, árbitros, agentes y noticias | `search` solo indexa jugadores, equipos y entrenadores |
| Estado de la cuenta (activa/suspendida) y del MFA | `users` y el perfil no devuelven esos campos |
| Secciones "Leagues" y "Clubs" del admin | Siguen en Redux porque los dashboards de club y entrenador aún las leen; duplican a Competiciones y Equipos |

---

## 8. Tests y validación

```bash
pnpm test                 # 172 archivos · 753 tests (unit), 25/11/2026
pnpm lint
pnpm build
pnpm validate:graphql     # 216/217 documentos válidos (falta refreshToken en la API)
```

- Tests de API: mockean `graphqlRequest` y comprueban variables, `auth` y la forma `{ input: { id, … } }`.
- Tests de páginas/paneles: `mockGraphqlByOperation` responde por nombre de operación; cada página cubre el
  fallback mock y el camino con datos de la API.
- Configuración de Vitest: `asyncUtilTimeout` 3 s (`vitest.setup.js`) y `testTimeout` 15 s en el proyecto `unit`
  (`vite.config.js`); con la suite en paralelo algunos tests superaban los límites por defecto.
- Estado de los datos en dev (25/11/2026): 1 temporada, 3 competiciones (NPFL, AFCON 2026, Copa FA de Nigeria),
  66 partidos, 375 eventos, 88 jugadores, 11 equipos (3 selecciones), 79 árbitros, 0 entrenadores, 30 estadios
  con coordenadas, 54 países, 54 federaciones, 0 noticias, 0 equipos destacados.
- Verificación visual: con `pnpm dev` y `.env.local` apuntando a dev, las páginas de §2 muestran solo datos reales.

---

## 9. Cómo añadir una integración nueva

1. Comprobar la firma real de la operación (introspección o `pnpm validate:graphql` tras escribirla).
2. Añadir el documento y la función en `api/<feature>Api.js` (lecturas sin `auth`, mutations con `auth: true`,
   `*Update` con el `id` dentro de `input`, fechas con `normalizeDates`).
3. Añadir el hook en `hooks/use<Feature>.js` con su clave de caché e invalidaciones.
4. UI: panel con `CrudPanel` para el admin (registrar sección en `AdminDashboard` + `dashboardNav` + i18n) y/o
   página pública API-first con fallback.
5. Tests: API (`*.test.js`) y página/panel con `mockGraphqlByOperation`.
6. `pnpm test && pnpm lint && pnpm validate:graphql`.
