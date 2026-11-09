# Partidos de las ligas (ESPN)

```bash
pnpm data:matches
```

1. `1-fetch.mjs`: para las 1.as divisiones que publica la API pública de ESPN
   (`site.api.espn.com`, sin clave): Sudáfrica, Nigeria, Ghana, Kenia, Uganda,
   Zambia y Zimbabue. Lee el calendario de la temporada vigente en ESPN y descarga
   cada día con partido (`.cache/<liga>/<AAAAMMDD>.json`, los días de hace más de
   una semana se reutilizan).
2. `2-build.mjs`: escribe `src/features/country/data/matches.json` (+ `matchesIndex.json`):
   fecha, estado (FT / NS / PST), estadio, marcador, goles y tarjetas (cuando ESPN
   los da) y, si hay goles por partido, la tabla de goleadores calculada (sin
   goles en propia puerta). Cada equipo se enlaza a su club de la liga.

Además descarga el resumen de cada partido terminado (`.cache/summary/<id>.json`): estadísticas por equipo
y alineaciones. Solo Sudáfrica los publica en ESPN; en el resto de ligas, `completeMatch`
(`src/features/country/data/clubMatches.js`) los genera.

**Fuente y uso.** La API de ESPN no está documentada ni autoriza expresamente la
reutilización. El equipo decidió usarla hasta que el backend publique los
partidos; las vistas de liga no muestran la fuente (decisión del equipo), queda
documentada aquí y en los datos (`source` en matches.json). A fecha de 2026-10-04 solo
Sudáfrica tiene cargada la temporada 2026–27; las demás ligas, la última temporada
que ESPN tiene (2025–26, o 2025 en Zimbabue).

Los goleadores de las demás ligas salen de Wikipedia (`pnpm data:standings`).
