# Identidad de los clubes (Wikipedia + Wikidata)

```bash
pnpm data:club-identity
```

Requiere la caché de `scripts/club-squads` (`pnpm data:squads`).

`1-fetch.mjs` escribe `src/features/country/data/clubIdentity.json`:

- **Ficha resumen (infobox) del artículo de cada club:** nombre completo, apodo (los dos primeros),
  fundación, presidente / chairman / propietario, estadio, aforo, web y colores de la 1.ª y 2.ª
  equipación (camiseta, pantalón, medias). Se descartan valores con restos de sintaxis.
- **Wikidata del club:** web oficial (P856), dirección (P6375) y fundación (P571) cuando la ficha
  no los da.
- **Edad media:** fecha de nacimiento (P569) de los jugadores enlazados desde la tabla de plantilla
  del artículo. Solo se publica si al menos la mitad de la plantilla (y 5 jugadores) tiene fecha;
  con menos, la muestra se sesga hacia los veteranos con artículo.

Cobertura (2026-10-04, 583 clubes): nombre completo 550, estadio 558, aforo 525, fundación 502,
presidente 418, equipación local 393 / visitante 323, web 254, edad media 13, dirección 1.

En la ficha del club (`src/features/country/data/clubProfile.js`), edad media, valor de la plantilla
(no hay fuente reutilizable), web y dirección usan un valor de ejemplo determinista cuando no hay
dato real (la web de ejemplo usa el dominio reservado `.example`), marcado con asterisco y nota
"Datos de ejemplo". El resto de campos sin dato muestran "Pendiente".
