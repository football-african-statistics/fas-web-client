# Africanos en el extranjero: banderas

La lista de jugadores africanos en el extranjero no necesita descarga propia: son los convocados reales de las
selecciones (`nationalSquads.json`, `pnpm data:national-teams`) cuyo club juega fuera de África. El país del club
(`clubNat`) se traduce a país y región en `src/features/abroad/data/hosts.js`.

Este script solo descarga las banderas de esos países:

```bash
pnpm data:abroad
```

`1-flags.mjs`: bandera de cada país de `HOST_ISOS` desde flagcdn.com (banderas de dominio público), de 80 px de
ancho, en `public/flags/<iso>.png`. Para Inglaterra, Escocia, Gales e Irlanda del Norte usa `gb-eng`, `gb-sct`,
`gb-wls` y `gb-nir`. Las banderas que ya existen no se vuelven a descargar.
