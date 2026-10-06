# Academias de fútbol africanas (Wikipedia)

Genera `src/features/academies/data/academies.json` (sede, fundación, fundador, web, sexo de los jugadores,
competiciones, categorías por edad y plantilla actual cuando el artículo los indica, y enlace a su primer equipo en
la liga nacional).

```bash
pnpm data:academies
```

1. `1-categories.mjs`: recorre las categorías de academias africanas de Wikipedia.
2. `2-extract.mjs`: añade búsquedas por país, valida cada artículo (fútbol, academia, ubicación africana, no
   biografías) y extrae los campos solo del infobox.
3. `3-build.mjs`: aplica las correcciones revisadas a mano (añadidas y excluidas, justificadas en el código) y
   escribe el JSON.

Los intermedios quedan en `.cache/` (ignorado por git).
