# Jugadores de las plantillas de liga (Wikipedia)

```bash
pnpm data:players        # 1-fetch.mjs + 3-wikidata.mjs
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
3. **`3-wikidata.mjs`**
   - Desde Wikidata (la entidad enlazada al artículo): nombre (P735), apellido (P734), nacionalidades (P27 y P1532,
     como códigos ISO alfa-2) y peso (P2067, kg).
   - Añade `givenName`, `familyName`, `nats` y `weight` a `leaguePlayers.json`. Caché en `.cache/wikidata.json`.
   - Cobertura (7/10/2026): 1.000 artículos → nombre 473, apellido 208, nacionalidades 815 (57 con doble), peso 77.

La web completa con datos generados deterministas lo que Wikipedia no tiene: altura, peso (IMC 21,5–24,5), pie, valor y contrato. Sin
Wikidata, nombre y apellido salen de separar el nombre mostrado; la segunda nacionalidad nunca se inventa ("—")
(`src/features/player/data/playerProfile.js`).
