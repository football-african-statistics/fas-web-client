# Árbitros internacionales FIFA por federación

Genera `src/features/directories/data/fifaReferees.json` con la lista FIFA de árbitros internacionales del año en
curso de las 54 federaciones africanas (árbitros, asistentes, VAR, futsal y fútbol playa; año de
internacionalidad y sexo).

```bash
pnpm data:referees
```

1. `1-scrape.mjs`: abre `inside.fifa.com/associations/<código FIFA>/referees` con Chrome (Playwright), pulsa
   "Show all" y lee la tabla (los datos vienen en la propia página).
2. `2-build.mjs`: normaliza las funciones y escribe el JSON.

Los intermedios quedan en `.cache/` (ignorado por git).
