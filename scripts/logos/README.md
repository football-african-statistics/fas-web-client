# Logos de ligas y academias (Wikipedia)

```bash
pnpm data:logos
```

1. `1-fetch.mjs`: ficha de la Wikipedia en inglés (1.ª división de cada país y academias con artículo):
   `logo` / `crest` / `badge`, o `image` en fichas de liga/club. Para las ligas cuya fuente es una temporada,
   sigue el enlace a la competición y prueba el título sin la temporada.
2. `2-other-wikis.mjs`: lo que falta, en las Wikipedias en francés, portugués, árabe, español, italiano,
   alemán, árabe egipcio y suajili (enlaces entre idiomas de Wikidata). Descarta banderas: varias Wikipedias
   ponen la bandera del país como logo de la liga.

Salida: `public/logos/<leagues|academies>/<id>.png` y metadatos (`file`, `license`, `source`) en
`src/features/country/data/leagueLogos.json` y `src/features/academies/data/academyLogos.json`.

Sin logo publicado, la web muestra el escudo de la federación del país (`nationalBadgeUrl`, ver
`scripts/national-teams/`), o su bandera si tampoco hay escudo. Igual que los escudos de clubes, la mayoría
son logos no libres alojados en Wikipedia bajo "uso legítimo".
