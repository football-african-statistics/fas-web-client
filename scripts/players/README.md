# Jugadores de las plantillas de liga (Wikipedia)

```bash
pnpm data:players        # 1-fetch.mjs
pnpm data:player-photos  # 2-photos.mjs
```

1. **`1-fetch.mjs`**
   - Lee el infobox "football biography" de los jugadores de las plantillas de club que tienen artículo en Wikipedia
     (enlazados desde la tabla de plantilla del club).
   - Datos: nacimiento, lugar, altura, posición, trayectoria por clubes (años, partidos, goles) y selección.
   - Necesita las cachés de `scripts/club-squads` y `scripts/club-identity`.
   - Salida: `src/features/player/data/leaguePlayers.json`.
2. **`2-photos.mjs`**
   - Foto de cada jugador: la imagen principal **libre** del artículo o, si no hay, la imagen (P18) de Wikidata.
   - Solo usa imágenes libres de Wikimedia Commons. Guarda una miniatura de 160 px en
     `public/players/<iso>/<club>/<jugador>.jpg` y los metadatos (licencia, autor, fuente) en `playerPhotos.json`.
   - Sin foto libre, la web muestra una silueta. No se generan caras.

La web completa con datos generados deterministas lo que Wikipedia no tiene: altura, pie, valor y contrato
(`src/features/player/data/playerProfile.js`).
