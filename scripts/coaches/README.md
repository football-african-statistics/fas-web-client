# Entrenadores de los clubes (Wikipedia + Wikidata)

```bash
pnpm data:coaches
```

Requiere las cachés de `scripts/club-squads` y `scripts/club-identity`.

`1-fetch.mjs` escribe `src/features/coaching/data/clubCoaches.json` con el entrenador de cada club
(nombre ya limpio de las plantillas publicadas):

1. Artículo del entrenador: enlace `manager` / `head coach` del infobox del club o, si no lo hay,
   búsqueda por nombre en Wikipedia (solo se acepta si el título contiene el nombre y el artículo
   es una biografía de fútbol).
2. Wikidata: nacimiento (P569) y lugar (P19), posición como jugador (P413), ciudadanía (P27) y país
   deportivo (P1532).
3. Infobox `football biography`: trayectoria como entrenador y como jugador con años (más completa
   que Wikidata) y selección en la que jugó. La nacionalidad que se muestra es la deportiva.

Cobertura (2026-10-04): 451 entrenadores, 143 con artículo, 129 con fecha de nacimiento, 125 con
trayectoria. Lo que falta lo genera `src/features/coaching/data/coachProfile.js` (determinista
por entrenador): nacimiento, licencia, formación, llegada al club, contrato y trayectorias.
