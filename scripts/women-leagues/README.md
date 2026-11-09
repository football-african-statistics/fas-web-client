# Ligas femeninas (Wikipedia / Wikidata)

Genera `src/features/women/data/womenLeagues.json` con la liga femenina de cada uno de los 54 países: nombre,
fundación, número de equipos, campeón actual, logo y lista de clubes.

```bash
pnpm data:women-leagues
```

`1-fetch.mjs` trabaja en tres pasos:

1. **Candidatas:** las ligas femeninas de Wikidata (P2094 = fútbol femenino), la categoría "Women's association
   football leagues in Africa" y el buscador de Wikipedia.
2. **Validación:** la página debe tener un "Infobox football league" del país, título de liga femenina y no ser una
   temporada, una copa o un club. Una liga provincial puntúa por debajo de la nacional.
3. **Datos:** el logo va a `public/logos/women/<iso>.png`.

La web añade esta liga a las del país como `<iso>-w1` (`leaguesFor` en `countryLeagues.js`). Sus plantillas salen
de las internacionales reales completadas con datos generados (`src/features/women/data/womenSquads.js`).
