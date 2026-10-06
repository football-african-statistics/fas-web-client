# Selecciones nacionales (Wikipedia)

Genera `src/features/nationalTeams/data/nationalTeams.json` (ficha de la selección masculina y femenina de los 54
países: apodo, federación, seleccionador, capitán, ranking FIFA actual/máximo/mínimo, récords y competiciones) y
`nationalSquads.json` (convocatoria actual: dorsal, posición, fecha de nacimiento, partidos, goles y club).

```bash
pnpm data:national-teams
```

1. `1-scrape.mjs`: lee la ficha **renderizada** de cada artículo (el ranking FIFA es una plantilla que solo se
   resuelve al renderizar) y la sección "Current squad" (`{{nat fs g player}}`). Valida que el código FIFA de la
   ficha sea el del país y que el artículo femenino lo sea.
2. `2-build.mjs`: estructura los campos y separa las convocatorias (se cargan bajo demanda en la web).

```bash
pnpm data:national-crests
```

3. `3-crests.mjs`: escudo de cada selección (`Badge` del infobox o, si es una bandera, el logo del artículo de la
   federación) → `public/crests/national/<iso>-<men|women>.png` y metadatos en `nationalCrests.json`. Son logos no
   libres alojados en Wikipedia bajo uso legítimo, igual que los escudos de clubes (`scripts/club-crests/`).

Los intermedios quedan en `.cache/` (ignorado por git).
