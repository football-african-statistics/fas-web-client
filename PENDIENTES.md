# Pendientes del proyecto

Estado a **25 de noviembre de 2026**. El detalle de lo hecho está en [CHANGELOG.md](CHANGELOG.md) y el de la API
en [API_INTEGRATION.md](API_INTEGRATION.md).

## Estado actual

- **Rama:** `feature/api-full-integration`, al día con `origin/release/development` y `master`. Los 6 commits del
  24–25/11 (hasta `53f9c09`) están **solo en local** (sin push ni PR).
- **Calidad:** 768 tests unitarios en verde (174 archivos, `pnpm test`), lint sin errores, build correcto y 223/224
  documentos GraphQL válidos (falta `refreshToken` en la API; comprobado de nuevo el 25/11).
- **Datos de la API:** se combinan con los estáticos en todas las páginas del menú principal, con el mismo diseño
  (`VITE_API_DATA=off` para mostrar solo estáticos). La API de dev tiene datos de prueba: para enseñar la web a
  clientes, usar el interruptor apagado.
- **API:** la documentación coincide con el schema (210 operaciones); el cliente usa 207.
- **Datos:** reales donde hay fuente (API FAS, Wikipedia / Wikidata, ESPN, lista FIFA). Lo demás son datos generados
  deterministas y sin etiqueta en la interfaz (ver la sección "Datos generados" de cada entrada del CHANGELOG).

## 1. Guardar el trabajo

- [ ] Push y PR de `feature/api-full-integration` (probablemente a `release/development`): 6 commits locales.

## 1b. Datos de la API con el mismo diseño (hecho el 25/11; queda)

Hecho: las ligas, clubes, jugadores y partidos de la API se combinan con los estáticos en `/country/…` y las
rutas antiguas redirigen allí (`VITE_API_DATA=off` para mostrar solo estáticos). Queda:

- [x] Copas nacionales de la API (Nigeria FA Cup) en `/country/…` (etiqueta "Copa").
- [x] `/club`, `/player`, `/matches`, `/stats` y `/compare` con el diseño del menú principal y los datos combinados;
      `/coach` → `/coaches`; ficha de árbitro de la API con `PersonHeader`; textos de contacto y tabla de árbitros
      traducidos.
- [x] Foto de los jugadores de la API (`imageUrl`) en la plantilla y la ficha.
- [ ] **Decisión pendiente:** una liga que está en las dos fuentes aparece dos veces (NPFL de Wikipedia y NPFL de la
      API). ¿Se fusionan cuando la API tenga datos reales?
- [ ] Páginas antiguas que quedan solo como respaldo (entidad no encontrada o `VITE_API_DATA=off`): `ClubPage`
      (`/club?team=`), `PlayerPage`, `LeaguePage`, `MatchDetailPage`, `CoachPage`, `NationalSquadPage`. Se pueden
      borrar cuando la API tenga datos reales y no hagan falta.
- [ ] Probar los entrenadores de la API con datos reales: la API de dev tiene 0 entrenadores (solo cubierto por tests).

## 1c. Pedir al backend

- [ ] Publicar `refreshToken` / `RefreshTokenInput` (las sesiones caducan antes de tiempo).
- [ ] `matchEvents(matchId:)`, `stages(competitionId:)` y `fixtures(stageId:)` responden `BAD_REQUEST` siempre.
- [ ] `continentMap` devuelve cada país dos veces y contadores de relleno (100/200/5).
- [ ] Los errores incluyen el `stacktrace` del servidor.
- [ ] Suscripciones `mediaStatusUpdate` / `ingestionDocumentProgress`: no están en el schema (¿endpoint WebSocket?).
- [ ] Partidos sin `stadiumId` y `fifaRanking` del seed no reales.

## 2. Decisiones de producto abiertas

| Tema | Pregunta |
|---|---|
| Árbitro FIFA → Partidos | Sus partidos no tienen ficha: los de liga son generados y los de CAF no tienen página de partido. ¿Creamos una ficha de partido internacional para poder poner el 🎬 y los filtros? |
| Tema claro | ¿Los textos secundarios pasan también al color del texto principal? Hoy solo cambió el tema oscuro. |
| Título del club | ¿"Estadísticas del equipo" en español o literal "Team stats"? |
| Jugador → Contrato y valor | "Contrato hasta" se repite con la fila Contrato de la caja Perfil. ¿Se quita de una? |
| Partidos completos → Más filtros | Hoy: minutos, aportación y nota. ¿Son los filtros que se querían? |
| Icono 🎬 | ¿En cada fila (actual) o dentro del panel desplegado? |
| Liga en las dos fuentes | La NPFL sale dos veces (Wikipedia, 20 clubes reales; API, 8 de prueba). ¿Se fusionan cuando la API tenga datos reales? |
| Reorganizar la navegación (aplazado el 20/10) | Propuesta **A** (recomendada): se mantienen los 8 botones y se reagrupan los menús; "Jugadores" pasa a "Personas" (jugadores \| cuerpo técnico y arbitraje). Propuesta **B**: 6 botones (Mercado ▾ y Medios ▾ juntan Traspasos/Valor y Noticias/FAS TV). ¿A o B? ¿Nombre "Personas", "Jugadores y staff" o "Protagonistas"? ¿Fútbol femenino como grupo dentro de Competiciones o como botón propio? |
| `/international` | ¿Se quita la etiqueta "SELECCIONES" / "CLUBES" bajo las pestañas, que repite la pestaña? |
| Vídeos de YouTube | ¿Conseguimos una clave gratuita de la YouTube Data API para cargar vídeos antiguos? Sin ella el RSS solo da los últimos 15 por canal y hay que ejecutar `pnpm data:videos` a menudo. |
| Champions femenina CAF | Faltan las fases previas por zonas (UNAF, WAFU, COSAFA…). Están en Wikipedia: ¿se añaden? |
| Estrategia de datos | Signal (FIFA Connect) cubre 6 de 54 países. ¿Pedimos a las federaciones sus datos de FIFA Connect o ampliamos el scraping de fuentes públicas? |

## 3. Configuración y revisión

- [x] `.env.local`: apunta a `https://api.fas-dev.site/graphql` (24/11/2026; el antiguo `fas-dev.site` ya no existe).
- [ ] Revisar los datos generados que aparecen junto a personas reales antes de enseñar la web en público: valor de
  mercado, agente, contrato, peso, email, móvil y clips de Highlights.
- [ ] Actualizar los resultados de la liga de Sudáfrica (`pnpm data:matches`): Kaizer Chiefs – Stellenbosch (13/10)
  ya se jugó y tiene vídeo, pero figura como no jugado.
- [ ] Revisar en móvil: Highlights, Partidos del entrenador y la caja Perfil del jugador de selección (solo se
  comprobaron en escritorio).

## 4. Depende del backend o de fuentes externas

- **Vídeos de partidos:** todos los 🎬 llevan a "aún no disponible". Cuando la API tenga vídeos, pasar su URL a
  `MatchVideo` (`src/features/country/pages/CountryMatchPage.jsx`, prop `src`) y generar los clips de Highlights a
  partir de ellos (`playerHighlights.js`).
- **Huecos de datos:**
  - 16 países sin clasificación de liga.
  - Unos 450 clubes sin entrenador ni plantilla real.
  - Academias de la mayoría de países.
  - ESPN solo tiene la temporada 2026–27 con detalle en Sudáfrica (`rsa.1`).
  - Wikidata casi no tiene estado civil, hijos ni segunda nacionalidad.
- **Sin fuente reutilizable** (siguen generados): valores de mercado (Transfermarkt prohíbe reutilizar), agentes
  (registro FIFA con cuenta), asistencias, mapas de calor e importes de traspasos.

## 5. Menores

- [ ] Excluir `coverage/` del lint (2 avisos).
- [ ] `src/features/checkout/components/PaymentForm.jsx`: aviso de React Compiler (usa una librería incompatible).
- [ ] Tests de Storybook (`pnpm test:storybook`): falta instalar los navegadores de Playwright.
