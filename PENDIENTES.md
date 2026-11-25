# Pendientes del proyecto

Estado a **25 de noviembre de 2026**. El detalle de lo hecho está en [CHANGELOG.md](CHANGELOG.md) y el de la API
en [API_INTEGRATION.md](API_INTEGRATION.md).

## Estado actual

- **Rama:** `feature/api-full-integration`, al día con `origin/release/development` y `master`. Los commits del
  24–25/11 están **solo en local** (sin push ni PR).
- **Calidad:** 753 tests unitarios en verde (`pnpm test`), lint sin errores, build correcto y 216/217 documentos
  GraphQL válidos (falta `refreshToken` en la API).
- **API:** la documentación coincide con el schema (210 operaciones); el cliente usa 207.
- **Datos:** reales donde hay fuente (API FAS, Wikipedia / Wikidata, ESPN, lista FIFA). Lo demás son datos generados
  deterministas y sin etiqueta en la interfaz (ver la sección "Datos generados" de cada entrada del CHANGELOG).

## 1. Guardar el trabajo

- [ ] Push y PR de `feature/api-full-integration` (probablemente a `release/development`).

## 1b. Conectar las dos capas de páginas (propuesta, pendiente de decisión)

Las páginas del menú principal (país, club de liga, selección, jugador de liga) son solo estáticas; las fichas de
la API son otras rutas (`/club?team=`, `/player/:id`, `/league/:id`, `/match/:id`). Hay que decidir cómo unirlas
antes de que el backend cargue datos reales.

## 1c. Pedir al backend

- [ ] Publicar `refreshToken` / `RefreshTokenInput` (las sesiones caducan antes de tiempo).
- [ ] `matchEvents(matchId:)` responde `BAD_REQUEST` siempre.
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
| Páginas antiguas de la API (`/club`, `/player/:id`) | No siguen el diseño nuevo. ¿Se rehacen? |

## 3. Configuración y revisión

- [x] `.env.local`: apunta a `https://api.fas-dev.site/graphql` (24/11/2026; el antiguo `fas-dev.site` ya no existe).
- [ ] Revisar los datos generados que aparecen junto a personas reales antes de enseñar la web en público: valor de
  mercado, agente, contrato, peso, email, móvil y clips de Highlights.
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
