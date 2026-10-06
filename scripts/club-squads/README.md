# Plantillas y entrenadores de clubes (Wikipedia)

Genera `src/features/country/data/squads/<iso>.json` con el entrenador y la plantilla actual de los clubes de
`src/features/country/data/countryLeagues.js`, mientras el backend no tenga clubes y jugadores por país.

```bash
pnpm data:squads
```

1. `1-match.mjs`: enlaza cada club con su artículo a partir de los enlaces de la tabla de su liga (o por título
   idéntico, o cuando todas las palabras del nombre están en el título).
2. `2-fetch.mjs`: busca los clubes sin enlace, descarga los artículos (API de Wikipedia, lotes de 50), descarta
   los que no son clubes de fútbol (sin `Infobox football club`) y extrae el entrenador (`manager` /
   `head coach`) y la plantilla (`{{Fs player}}` de la sección de plantilla actual).
3. `3-build.mjs`: limpia los valores (marcado, citas, datos fechados, equipos femeninos) y escribe un JSON por
   país.

Los intermedios quedan en `.cache/` (ignorado por git). Solo se guardan datos presentes en la fuente: si un club
no tiene artículo, entrenador o plantilla, la ficha muestra "pendiente".
