# Pendientes del proyecto

Estado a **7 de octubre de 2026**. El detalle de lo hecho está en [CHANGELOG.md](CHANGELOG.md).

## Estado actual

- **Rama:** `feature/api-full-integration`.
  - El commit `2ac8904` está en `origin`, pero **no en `master`**: el PR #8 se fusionó solo hasta `14b7d7d`.
  - El trabajo del 7/10 (ver CHANGELOG) **no está en ningún commit**.
- **Calidad:** 698 tests unitarios en verde (`pnpm test`), lint sin errores y los 200 documentos GraphQL válidos
  contra `https://fas-dev.site/graphql`.
- **Datos:** reales donde hay fuente (API FAS, Wikipedia / Wikidata, ESPN, lista FIFA). Lo demás son datos generados
  deterministas y sin etiqueta en la interfaz (ver la sección "Datos generados" de cada entrada del CHANGELOG).

## 1. Guardar el trabajo

- [ ] Commit del trabajo del 7/10.
- [ ] PR de `feature/api-full-integration` a `master` (incluye `2ac8904`).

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

- [ ] `.env.local`: volver a `VITE_API_URL=https://fas-dev.site/graphql` (sigue en `http://` desde que el HTTPS estuvo
  caído el 3/10; ya responde).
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
