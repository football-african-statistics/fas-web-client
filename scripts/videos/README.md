# Vídeos reales (YouTube)

Genera `src/features/media/data/youtubeVideos.json` con los vídeos de canales oficiales de YouTube. La web los
muestra con el reproductor de YouTube insertado (`youtube-nocookie.com`): FAS TV, el resumen de cada partido, la
pestaña Multimedia del club y la de cada competición de la CAF.

```bash
pnpm data:videos
```

**`1-youtube.mjs`**

- **Canales:** solo los enlazados desde la web oficial de la CAF o del club (`CHANNELS`):
  - CAF TV (cafonline.com).
  - Kaizer Chiefs (kaizerchiefs.com).
  - Mamelodi Sundowns TV (sundownsfc.co.za).
  - Al Ahly SC (alahlyegypt.com).
- **Sin clave:** la lista pública de cada canal (`/feeds/videos.xml?channel_id=…`) da sus **15 últimos vídeos**.
- **Acumula:** cada ejecución añade los vídeos nuevos y conserva los anteriores. Conviene ejecutarlo a menudo (por
  ejemplo, a diario) para no perder vídeos que salen de esos 15.
- **Se puede insertar:** se comprueba cada vídeo con `oembed`; si el canal lo impide, no se guarda.
- **Del título:** se sacan los equipos, el marcador (si lo trae) y la competición. Ejemplos:
  - "Morocco 6-0 Egypt | Match Highlights | …"
  - "Match Highlights | Kaizer Chiefs vs. Stellenbosch FC | 2026/27 Betway Premiership"
  - Los títulos en árabe (Al Ahly) no traen nombres en caracteres latinos: se muestran en el canal del club, sin
    asociarse a un partido.

**En la web** (`src/features/media/data/youtubeVideos.js`):

- `videoForMatch(m)`: resumen del partido si los dos equipos coinciden (sin sufijos FC/SC; vale un nombre contenido
  en el otro), se publicó entre el día del partido y 10 días después y, si el título trae marcador, coincide.
- `clubVideos(iso, club)`: vídeos del canal oficial del club.
- `competitionVideos(code)`: vídeos de CAF TV de esa competición (AFCON, CHAN, Champions…); el futsal, el fútbol
  playa, las categorías sub-X y los sorteos no cuentan.

**Para añadir un canal:** su enlace ha de salir en la web oficial del club o de la competición. Se añade a
`CHANNELS` con su `channel_id` (`UC…`) y, si es de un club, `club: { iso, name }`.

**Vídeos antiguos:** la lista pública solo da los 15 últimos. Para cargar temporadas enteras haría falta la API de
datos de YouTube (clave gratuita de Google Cloud): `playlistItems` sobre la lista de subidas del canal (`UU…`).
