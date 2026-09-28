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
cp .env.example .env      # VITE_API_URL=https://fas-dev.site/graphql
pnpm dev
```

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
  lib/            cliente GraphQL, tokens, fechas, vínculos cuenta ↔ entidad
  routes/         árbol de rutas (AppRoutes.jsx)
  i18n/           traducciones
  test/           utilidades de test
scripts/          utilidades de desarrollo (validate-graphql.mjs)
reports/          informes para cliente y equipos
```

## Documentación

- **[Integración con la API GraphQL](API_INTEGRATION.md)**: arquitectura y patrones, qué operación usa
  cada pantalla, panel de administración, particularidades de la API real, qué sigue en mock y cómo añadir
  una integración nueva.
- **[CHANGELOG](CHANGELOG.md)**: historial de cambios.
- **[Peticiones para backend](reports/FAS-peticiones-backend-2026-09-28.pdf)**: lo que falta en la API para
  completar la web.
