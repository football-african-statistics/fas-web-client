# Navegación anterior (copia de seguridad)

Copia exacta de la navegación tal como estaba el 2026-10-05, antes de reorganizarla en 5 secciones:

- `LegacyTopNav.jsx`: barra principal (Inicio, Competiciones internacionales, Competiciones int'l de clubes, FAS TV,
  Membresía, Soporte, FAQ, Términos).
- `LegacySubNav.jsx`: barra secundaria "Explorar" (Extranjero, Traspasos, Noticias, Selección nacional, Valor de
  mercado).
- `LegacyFooter.jsx`: pie con sus enlaces.

Siguen compilando y tienen sus tests, para poder volver a ellas en cualquier momento.

## Cómo volver a la navegación anterior

Cualquiera de las dos opciones:

1. Variable de entorno (sin tocar código): `VITE_NAV=legacy` en `.env.local` (o al arrancar:
   `VITE_NAV=legacy pnpm dev`) y reiniciar.
2. Por defecto en el código: en `src/config/navigation.js`, `DEFAULT_NAV = "legacy"`.

`Layout.jsx` elige la navegación con `NAV_VERSION`. Las rutas antiguas siguen existiendo, así que los enlaces de la
navegación anterior funcionan igual.
