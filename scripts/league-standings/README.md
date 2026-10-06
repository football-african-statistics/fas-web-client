# Clasificaciones de las ligas (Wikipedia)

```bash
pnpm data:standings
```

1. `1-fetch.mjs`: para la 1.ª división de cada país (`countryLeagues.js`) busca los
   artículos de temporada ("2026–27 Egyptian Premier League"...) entre los enlaces
   del artículo de la liga y por título, y descarga el HTML de las 3 más recientes
   y del propio artículo de la liga en `.cache/html/`.
2. `2-build.mjs`: lee las tablas de clasificación (Module:Sports table) y escribe
   `src/features/country/data/standings.json` + `standingsIndex.json` (índice ligero).
   - Temporada: la más reciente con partidos jugados. Si es la de 2026 y está en
     curso, se guarda también la anterior (tabla final).
   - Todas las tablas de la temporada: fase regular, play-offs, grupos.
   - Por fila: posición, equipo, PJ, G, E, P, GF, GC, DG, Pts, marcas de estado
     ((C), (R)...), zona (color + texto de clasificación/descenso) y racha de los
     últimos 5 partidos cuando el artículo publica "resultados por jornada".
   - Por tabla: fecha de actualización, fuente original, criterios de desempate.
   - Cada equipo se enlaza a su club de la liga (artículo validado en
     `scripts/club-squads/.cache/squads.json` o nombre normalizado).
   - El artículo de la liga solo se usa si la tabla indica a qué temporada corresponde.

Países sin artículo de temporada ni tabla fechada: clasificación pendiente.
