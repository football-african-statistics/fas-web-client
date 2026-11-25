# FAS Web Client

Cliente web de **FAS — Football African Statistics**: web pública (competiciones, ligas, partidos,
jugadores, entrenadores, selecciones, estadísticas), paneles por rol (jugador, entrenador, árbitro, club,
academia, agente) y panel de administración interno, conectados a la API GraphQL de FAS.

## Stack

- React 19 + Vite · React Router 7
- TanStack Query (datos de la API) · Redux Toolkit (auth mock y datos de demostración)
- react-hook-form + zod · i18next (en, es, fr, pt, ar)
- Tailwind CSS 4 + design system propio (`src/styles`)
- Vitest + Testing Library · Storybook · ESLint + Prettier
- Otras: axios, dayjs, graphql-ws, react-globe.gl / three

## Puesta en marcha

El proyecto usa **pnpm** (versión fijada en `packageManager`; se activa con corepack).

```bash
corepack enable
pnpm install
cp .env.example .env.local   # VITE_API_URL=https://api.fas-dev.site/graphql
pnpm dev
```

> **Importante:** sin `VITE_API_URL` el cliente llama a `http://localhost:3000/graphql` y, si ahí no hay
> backend, **todas las páginas muestran el contenido de demostración** (no hay error visible). Desde el
> 24/11/2026 la API de dev está en `https://api.fas-dev.site/graphql` (el antiguo `fas-dev.site` ya no existe).

## Scripts

| Script                        | Qué hace                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`                    | Servidor de desarrollo                                                          |
| `pnpm build` / `pnpm preview` | Build de producción / previsualización                                          |
| `pnpm test`                   | Tests unitarios (Vitest)                                                        |
| `pnpm test:coverage`          | Tests con cobertura                                                             |
| `pnpm lint`                   | ESLint                                                                          |
| `pnpm validate:graphql`       | Valida todos los documentos GraphQL del cliente contra el schema real de la API |
| `pnpm storybook`              | Storybook en el puerto 6006                                                     |

## Estructura

```
src/
  app/            store de Redux (auth y datos de demostración)
  components/     atoms / molecules / organisms del design system
  features/<x>/   api/ (GraphQL) · hooks/ (TanStack Query) · components/ · pages/ · utils/
  lib/            cliente GraphQL, tokens, fechas, formato de entidades, vínculos cuenta ↔ entidad
  routes/         árbol de rutas (AppRoutes.jsx)
  i18n/           traducciones
  test/           utilidades de test
scripts/          validate-graphql.mjs y los importadores de datos públicos (cada carpeta con su README)
reports/          informes para cliente y equipos
```

## Documentación

- **[Integración con la API GraphQL](API_INTEGRATION.md)**: arquitectura y patrones, qué operación usa
  cada pantalla, panel de administración, particularidades de la API real, qué sigue en mock y cómo añadir
  una integración nueva.
- **[CHANGELOG](CHANGELOG.md)**: historial de cambios.
- **Datos públicos** (mientras la API no los tenga): `pnpm data:<nombre>` regenera cada conjunto (ligas,
  plantillas, escudos, selecciones, competiciones internacionales, árbitros…). Fuente y pasos en el README de cada
  carpeta de `scripts/`.
- **Navegación**: 5 secciones definidas en `src/components/organisms/navSections.js`. La anterior está en
  `src/components/organisms/legacy-nav/` y vuelve con `VITE_NAV=legacy` (ver su README).
- **Datos de la API en el menú principal** (`src/features/apiData/`): las ligas, clubes, jugadores y partidos de
  la API se combinan con los estáticos en `/country/…`, con el mismo diseño, y las rutas antiguas
  (`/club?team=`, `/player/:id`, `/league/:id`, `/match/:id`, `/national-squad/:id`) redirigen allí.
  `VITE_API_DATA=off` muestra solo los datos estáticos.
- **[Peticiones para backend](reports/FAS-peticiones-backend-2026-09-28.pdf)**: lo que falta en la API para
  completar la web.
