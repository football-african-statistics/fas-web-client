# Escudos de clubes (Wikipedia)

```bash
pnpm data:crests
```

Requiere la caché de `scripts/club-squads` (`pnpm data:squads`): solo se usan los
artículos validados como club.

1. Lee el fichero del infobox (`image` / `logo` / `crest` / `badge`) de cada club.
2. Pide a la API de Wikipedia la miniatura de 96 px (los SVG se rasterizan), la
   página del fichero y la licencia (`NonFree` → `"fair use"`).
3. Descarga a `public/crests/<iso>/<club>.png` y escribe los metadatos en
   `src/features/country/data/clubCrests.json` (`{ ISO: { slug: { file, license, source } } }`).

Algunas miniaturas son JPEG/GIF guardadas con extensión `.png`; los navegadores
detectan el formato por el contenido.

**Licencias.** La mayoría de los escudos son logos no libres que Wikipedia aloja
bajo "uso legítimo" (fair use). El equipo decidió servirlos en FAS con atribución:
la ficha del club (`/country/:slug/club/:club`) muestra "Escudo: Wikipedia ·
licencia · ver archivo" con enlace a la página del fichero. Revisar antes de un
uso comercial o sustituir por los escudos que sirva la API.
