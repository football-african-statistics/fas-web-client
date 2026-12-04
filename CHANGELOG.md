# Changelog

## 2026-11-25 — Listados con el mismo diseño y datos combinados

### Cambiado

- **`/player`:** siempre el directorio en mosaico de FAS (plantillas, convocados en el extranjero y, dentro, los
  jugadores de la API con su valor real). Antes, si la API tenía jugadores, solo se veía su tabla.
- **`/club`:** clubes por país y liga; los de la API, dentro de su país (sin tarjetas aparte).
- **`/matches`:** una tarjeta por competición (ligas de ESPN + ligas y copas de la API) con las filas de las páginas
  de liga, pestañas Resultados / Próximos partidos y enlace al resumen. Traducido.
- **`/stats`:** goleadores, asistentes y minutos con el bloque de las páginas de liga; selector con todas las ligas
  por país (estáticas y de la API).
- **`/compare`:** cualquier jugador de FAS (buscador), con el mosaico de las plantillas y sus estadísticas de
  temporada; el mejor valor en verde. Traducido.
- **Árbitro de la API (`/referees/:id`):** cabecera `PersonHeader`, como los árbitros FIFA y los jugadores.
- Tabla de árbitros y bloque de "Suscríbete para ver los datos de contacto" traducidos.

### Añadido

- **Copas nacionales de la API** en la página del país (etiqueta "Copa"), con sus partidos y resúmenes.
- **Entrenadores de la API** en `/coaches/:iso/:club`; `/coach?coach=` redirige allí y `/coach` a `/coaches`.
- **Fotos de los jugadores de la API** (`imageUrl`) en la plantilla y la ficha.
- Solo se piden a la API los países que tienen competiciones (una consulta previa), no los 54.

## 2026-11-25 — Datos de la API con el mismo diseño en toda la web

### Añadido

- **Ligas, clubes, jugadores y partidos de la API en las páginas del menú principal** (`/country/…`), combinados
  con los de Wikipedia/ESPN y con los mismos componentes (`src/features/apiData/`):
  - País: la liga de la API aparece junto a las estáticas (antes las sustituía).
  - Liga: equipos, clasificación, goleadores, asistentes, próximos partidos y resultados.
  - Club: cabecera con sus partidos, plantilla con los valores de mercado reales, entrenador, resultados.
  - Jugador: nacimiento, altura, peso, pie y valor de la API.
  - Partido: goles con asistencias, tarjetas, público, alineaciones (sistema deducido de los titulares) y
    estadísticas reales; lo que la API no tiene (pases, paradas…) sigue generado.
- **Rutas antiguas → páginas nuevas:** `/club?team=`, `/player/:id`, `/league/:id`, `/match/:id` y
  `/national-squad/:id` redirigen a `/country/…`, `/national-teams/:iso` o la página de la competición
  internacional (AFCON…). Si la entidad no se encuentra, queda la página antigua.
- **Interruptor `VITE_API_DATA=off`:** solo datos estáticos (para enseñar la web mientras la API de dev tenga
  datos de prueba).

### Cambiado

- Clasificación, goleadores, asistentes, minutos, cuadro de copa e historial de árbitros piden el equipo y el
  jugador en la misma consulta: `LeaguePage`, `StatsHubPage`, `CompetitionStages` y las páginas de árbitro ya no
  descargan las listas completas de equipos (300) y jugadores (500).
- La miga de pan se actualiza cuando llegan los datos de la API (nombre de la liga en lugar de su id).

## 2026-11-25 — Auditoría de la API y reutilización en las fichas

### Cambiado

- **Cabecera de país** con datos reales (antes los mismos valores de Camerún en los 54 países: "5× CAN",
  "8 Mundiales", "Ranking #47", "FIFA desde 1962", "28 academias"):
  - Insignias: títulos o participaciones en la CAN, participaciones en Mundiales, ranking FIFA (Wikipedia; la API
    solo si falta) y nº de academias.
  - Zona de la CAF (UNAF, WAFU, COSAFA, CECAFA, UNIFFAC) en lugar de "África Central" para todos.
  - Tira de cifras: jugadores de las plantillas, divisiones de `countryLeagues`, año del primer partido
    internacional (sustituye a "Miembro FIFA desde") y academias reales.
- **Mapa:** se ignoran los contadores de `continentMap`, que la API devuelve con el mismo relleno en todos los países.
- **Partidos filtrados en el servidor** (`matches(teamId, status…)`) en la ficha de club, de entrenador y en el
  historial del jugador.

### Añadido

- **Fotos y vídeos** (`MediaGallery`, con duración) en las fichas de club, entrenador, árbitro, partido y liga.
  Si la entidad no tiene media, no se muestra nada.
- **Noticias relacionadas** (`RelatedNews`) en club, jugador, partido y liga: noticias de la redacción vinculadas a
  la entidad.
- **Favoritos ☆** en las fichas de club, jugador y entrenador de la API.
- **Estadio y aforo reales** en la ficha de club cuando sus partidos traen estadio.

### Corregido

- Buscador de eventos del gestor de media: `matchEvents(matchId:)` falla en la API, ahora filtra en el cliente.
- Tests del menú lateral del admin adaptados a los grupos desplegables.

## 2026-10-20 — Competiciones femeninas de clubes

### Añadido

- **CAF Women's Champions League** (`/international/caf-wcl`), con datos reales de Wikipedia (ESPN no la tiene;
  `scripts/international/4-women-clubs.mjs`, encadenado en `pnpm data:international`):
  - Ediciones 2021–2025: 80 partidos con grupos, semifinales, tercer puesto y final.
  - Campeones: Mamelodi Sundowns (2021, 2023), AS FAR (2022, 2025) y TP Mazembe (2024).
  - 19 clubes enlazados con su ficha de la liga femenina de su país.
  - La edición 2026 (Egipto) aún no tiene partidos: aparecerá al volver a ejecutar el script cuando se juegue.
- **Pestaña Clubes de `/international`:** grupos "Masculino" (Champions, Confederación) y "Femenino" (`CLUB_GROUPS`).
  En el menú Competiciones › Clubes, subtítulos Masculino / Femenino.
- **Ficha de un club femenino → Continental:** sus participaciones en la Champions femenina, con partidos y grupo (por
  ejemplo, AS FAR Women, campeón 2025).
- La página de la competición muestra los vídeos de CAF TV de la Champions femenina (hoy, el sorteo de 2026).
- Como se juega en un solo año, sus ediciones se etiquetan "2025" (no "2025-26", como las de clubes masculinas).

## 2026-10-20 — Vídeos reales de canales oficiales de YouTube

### Añadido

- **Índice de vídeos reales** (`pnpm data:videos`, `scripts/videos/1-youtube.mjs`, README en la misma carpeta):
  - Canales: CAF TV, Kaizer Chiefs, Mamelodi Sundowns TV y Al Ahly. Solo los enlazados desde la web oficial de la CAF
    o del club.
  - Lee la lista pública de cada canal (15 últimos vídeos, sin clave) y comprueba que cada vídeo se puede insertar en
    otras webs.
  - Saca del título los equipos, el marcador y la competición.
  - Acumula entre ejecuciones; primera carga: 60 vídeos (`src/features/media/data/youtubeVideos.json`).
- **Reproductor de YouTube insertado** (`youtube-nocookie.com`, `media/components/YouTubeGallery.jsx`) en:
  - **FAS TV:** sustituye los 6 vídeos inventados (títulos y visitas de ejemplo) por los reales, con filtro por
    canal.
  - **Ficha de partido:** el resumen oficial del partido, si lo hay (`videoForMatch`). Hoy, 4 partidos de Kaizer
    Chiefs de la Betway Premiership 2026/27. Los demás siguen con "aún no disponible".
  - **Club → Multimedia:** "Canal oficial" con los vídeos de su canal (Kaizer Chiefs, Mamelodi Sundowns, Al Ahly).
    Empieza por el último resumen de partido.
  - **Competición internacional → Resumen:** los vídeos de CAF TV de esa competición (sin futsal, playa, sub-X ni
    sorteos). Aparece en cuanto CAF TV publique de esa competición.

### Pendiente

- La lista pública solo da los 15 últimos vídeos de cada canal: hay que ejecutar `pnpm data:videos` a menudo. Para
  cargar temporadas enteras hace falta una clave (gratuita) de la API de datos de YouTube.
- Los clips por jugador de la pestaña Highlights siguen sin vídeo real: los canales publican resúmenes de partido
  completos, no jugadas sueltas.

## 2026-10-20 — Botones directos en la barra: Traspasos, Valor de mercado, Noticias y FAS TV

### Cambiado

- La barra principal pasa de 5 secciones a 4 secciones con desplegable (Competiciones, Equipos, Jugadores, Datos) y
  **4 botones directos sin desplegable**: Traspasos, Valor de mercado, Noticias y FAS TV (`groups: []` en
  `navSections.js`). Traspasos y Valor de mercado salen del menú Datos; FAS TV, del de Noticias.
- Para que quepan los 8 botones sin desbordar la barra:
  - Entre 1280 y 1536 px el buscador se reduce a un botón 🔍 que abre el campo debajo, y se ajusta el espaciado.
  - El menú hamburguesa aparece por debajo de 1280 px (antes, de 1024 px).
  - Comprobado sin desplazamiento horizontal a 1920, 1440, 1366, 1280 y 1100 px, y en móvil.
- Migas de pan de los botones directos: Inicio › Traspasos (sin repetir la sección).

## 2026-10-20 — Menú Jugadores: internacionales, seleccionadores y árbitros FIFA / no FIFA

### Añadido

- **Jugadores internacionales** (`/international-players`, `NationalPlayersPage.jsx`): todos los convocados de las 54
  selecciones (masculina y femenina), jueguen en África o fuera, con filtros de selección, dónde juega, posición y
  búsqueda. Cada uno abre su ficha de selección.
- **Seleccionadores** (`/national-coaches`, `NationalCoachesPage.jsx`): el entrenador de cada selección (Wikipedia,
  `nationalTeams.json`), con su ranking FIFA y enlace a la selección. "Vacant" / "N/A" se muestran como "Vacante" e
  "(interim)" como etiqueta "Interino" (`coachOfTeam` en `teams.js`).
- **Árbitros FIFA / no FIFA** como opciones hijas de "Árbitros" en el menú (`child` en `navSections.js`):
  `/referees?type=fifa` (árbitros de la plataforma que están en la lista FIFA, y la lista FIFA) y
  `/referees?type=national` (los de la plataforma que no están). Un árbitro es FIFA si la API lo marca o si su nombre
  está en la lista FIFA (`isFifaReferee` en `refereeProfile.js`).
- La cabecera del directorio de árbitros pasa a estar traducida (antes "Referees Directory" fijo en inglés).

## 2026-10-20 — Botón Volver y migas de pan en toda la plataforma

### Añadido

- **Botón "← Volver"** al principio de la barra de migas, en todas las páginas salvo el inicio. Vuelve a la página
  anterior; si se entró directamente (enlace o recarga), sube al nivel anterior de las migas. En móvil queda fijo a la
  izquierda y las migas se desplazan.
- **Migas de pan en toda la plataforma:** también en el panel del usuario (Inicio › Mi panel › Mensajes…), en iniciar
  sesión, registro y recuperar contraseña, en las páginas antiguas de entrenador y de convocatoria, y "Página no
  encontrada" en las URL desconocidas. Noticia, academia y árbitro (ficha antigua) muestran su nombre en lugar de
  "Detalle".
- **Volver arriba al cambiar de página** (`src/components/atoms/ScrollToTop.jsx`): antes se llegaba a la página nueva
  con el desplazamiento de la anterior y no se veía la barra. No lo hace al volver atrás, al cambiar de pestaña
  (`?tab=`) ni con `#ancla`.

### Cambiado

- Se quita "Todas las competiciones →" del menú "Competiciones".
- Se quitan los enlaces "← …" de cada página (19 páginas): los sustituye el botón Volver. La ficha de selección
  conserva su enlace al país ("Egipto →").

## 2026-10-20 — Competiciones internacionales: título por pestaña, sin "Todas"

### Cambiado

- `/international` tiene dos pestañas, **Selecciones** (por defecto) y **Clubes**; se quita "Todas". El título y el
  subtítulo cambian con la pestaña: "Competiciones internacionales de selecciones" / "… de clubes" (antes siempre
  "Competiciones Internacionales"). La tabla "Últimos campeones" muestra los de la pestaña.
- **Competiciones de selecciones agrupadas por tipo** (`NATIONAL_GROUPS` en
  `src/features/competitions/data/international.js`): Torneos finales (AFCON, CHAN), Eliminatorias (AFCON
  Qualifiers, World Cup Qualifiers) y Femenino (WAFCON). Igual en la pestaña Selecciones de `/international` y en el
  menú "Competiciones" (subtítulos `headKey` dentro de un grupo de `navSections.js`).
- Tests: más margen de tiempo para dos tests de páginas con muchos datos (`LeagueLeaders`, `NationalPlayerPage`), que
  fallaban por tiempo con la suite completa.
- Migas de pan: la página y cada competición cuelgan de su pestaña (p. ej. Inicio › Competiciones › Competiciones
  internacionales de clubes › CAF Champions League).

## 2026-10-20 — Segunda división en los 54 países

### Añadido

- **2.ª división en todos los países**, aunque no haya información: sale como tarjeta atenuada "Pendiente" en la
  ficha del país y en la columna "2.ª división" de `/leagues`. Hasta ahora la tenían 37 países; se añade a 17
  (`src/features/country/data/countryLeagues.js`).
  - **Nombre real** (Wikipedia, 2026-10-20), del campo "relegation" del artículo de la 1.ª división o de su propio
    artículo: Benín (Benin Second Division), Comoras (Comoros Second Division), Mauritania (Mauritanian 2nd Division),
    Mauricio (Mauritian National Division One), Sudán (League of Local Associations) y Togo (Championnat National de
    2ème Division).
  - **Sin nombre en ninguna fuente:** "Segunda división" traducido (`nameKey: "pages.country.secondDivision"`, ver
    `leagueLabel()`): Burkina Faso, Cabo Verde, República Centroafricana, Chad, Congo, Eritrea, Guinea,
    Guinea-Bisáu, Madagascar, Malí y Santo Tomé y Príncipe. No se inventa el nombre.

## 2026-10-20 — Migas de pan en lugar de la barra de sección

### Cambiado

- **Barra de sección oculta** (la segunda barra tipo pestañas, `SubNav`). El código se mantiene. Para volver a
  mostrarla: `VITE_SUBNAV=on` en el entorno, o `DEFAULT_SUBNAV = true` en `src/config/navigation.js`. La navegación
  anterior (`VITE_NAV=legacy`) no cambia.

### Añadido

- **Migas de pan** bajo la barra principal en todas las páginas salvo el inicio
  (`src/components/molecules/Breadcrumbs.jsx`; las rutas, en `src/components/organisms/breadcrumbs.js`):
  - Inicio › sección › página del menú (p. ej. Inicio › Equipos › Clubes).
  - Fichas: siguen la jerarquía, con enlace en cada nivel salvo el último. Ejemplos:
    Inicio › Jugadores › Egipto › Egyptian Premier League › Al Ahly › Mohamed El Shenawy;
    Inicio › Jugadores › Árbitros › Nigeria › Abubakar Abdullahi.
  - Los nombres salen de los datos del cliente (países, ligas, clubes, entrenadores, árbitros FIFA, agentes). El
    jugador de liga, el de selección y el partido ponen su nombre al cargar (`usePageCrumb(label)`).
  - En móvil se desplazan solas hasta el final para que se vea la página actual.
- Los enlaces "← …" de cada ficha se sustituyen por el botón Volver global (ver la entrada siguiente).

## 2026-10-20 — Favoritos con estrella

### Añadido

- **Estrella ☆ / ★ junto al nombre** en la cabecera de las fichas de jugador de liga, jugador de selección, club,
  selección, entrenador y árbitro FIFA (`src/features/favorites/components/FavoriteStar.jsx`; las cabeceras reciben
  la prop `star`). La estrella va pegada a la última palabra del nombre (`src/components/atoms/NameTail.jsx`).
- **Página `/favorites`** (pública): favoritos agrupados por tipo (jugadores, clubes, selecciones, entrenadores,
  árbitros, agentes), con escudo o bandera, enlace a su ficha y la estrella para quitarlos. `/dashboard/favorites`
  redirige aquí.
- **Acceso ⭐ en la barra superior** con el número de favoritos (`FavoritesLink.jsx`).
- **Sin cuenta:** cualquiera puede guardar favoritos. Se guardan en este navegador (`dataSlice.favorites`, que ya se
  persistía en `localStorage`) con `userEmail: null`. Con sesión se ven los propios y los del navegador.

### Cambiado

- El botón "☆ Follow" del directorio de árbitros, la ficha antigua de árbitro y el directorio de agentes pasa a ser la
  misma estrella. Se borra `FollowButton.jsx`.
- Tests: `chName()` en `src/test/test-utils.jsx` busca el nombre de la cabecera aunque la estrella lo parta en dos
  nodos.

### Pendiente del backend

- La API no tiene operaciones de favoritos (revisadas las 209 operaciones en vivo). Cuando las tenga
  (p. ej. `favorites`, `favoriteAdd`, `favoriteRemove`), cambiar solo `addFavorite` / `removeFavorite` /
  `favoritesOf` en `src/app/slices/dataSlice.js`.

## 2026-10-20 — Mapa de calor por partido en la ficha del jugador

### Añadido

- **Mapa de calor de cada partido** en las pestañas **Temporada** y **Partidos completos** del jugador de liga: al
  desplegar un partido, debajo de las estadísticas y las incidencias aparece el campo con su mapa de calor en ese
  partido, los minutos jugados y la dirección de ataque (panel común `MatchDetail` / `MatchHeatmap` en
  `src/features/player/components/PlayerTabs.jsx`).
  - Usa el sistema de su club en ese partido (alineación) o, si no lo hay, el del club, y el mismo puesto que en la
    cabecera.
  - Un punto cada ~3 minutos jugados, más uno cerca del área rival por cada disparo del partido.
  - El mapa va centrado en el panel.

### Corregido

- **Detalle desplegado de Partidos completos en móvil** (jugador y entrenador, `MatchesTable`): ocupaba el ancho de
  toda la tabla y se cortaba. Ahora ocupa el ancho visible y no se mueve al desplazar la tabla de lado (`.fm-scroll`
  con `container-type` y `.fm-detail-in` con `position: sticky` en `src/styles/design-system.css`).

### Datos generados (sin fuente; buscar y reemplazar cuando la API los tenga)

- Mapa de calor por partido: `matchHeatmapPoints` en `src/features/player/data/playerHeatmap.js`, determinista por
  jugador y partido (semilla `heatmap-match:<club>|<jugador>|<id del partido>`).

## 2026-10-07 — Fichas de entidad: diseño común, perfil del jugador, partidos, Highlights y vídeo

### Cambiado

- **Textos secundarios en blanco (tema oscuro).** `--text2` y `--text3` pasan a `#ffffff` en
  `src/styles/design-system.css`. Los grises anteriores (`#8aa6c4`, `#869ebd`) están en el comentario. El tema claro no
  cambia. El tooltip del mapa de África también pasa a blanco.
- **Diseño común de las fichas** (club, jugador de liga, jugador de selección, entrenador, árbitro FIFA, agente,
  academia, selección y fútbol femenino por país):
  - La columna de detalles / perfil va a la **izquierda** (`.ov-grid.ov-side-left`). En móvil se mantiene el orden del
    HTML.
  - Caja de estadísticas (`ClubProfileStats`): **tabla a la izquierda, gráfico a la derecha y barras por defecto**
    (Polar sigue disponible). Props `chartSide` y `defaultMode` por si alguna ficha necesita otra cosa.
  - Títulos: "Estadísticas del equipo / del jugador / del entrenador / del árbitro / del agente / de la academia / de
    la selección" (antes "Perfil del …"), en los 5 idiomas.
  - Dos tablas iguales lado a lado: 50 % / 50 % (`.grid-2.grid-half`) en Trayectoria del jugador y del entrenador y en
    Partidos del club (antes 320 px + resto, que cortaba los nombres de "Próximos partidos").
- **Ficha de club:** el **Cuerpo técnico** pasa a una pestaña propia, al lado de Plantilla. "Detalles del club" se
  queda con todos los datos de identidad. Se probó recuperar la caja "Estadio e identidad" y se descartó por
  duplicar datos.
- **Ficha de jugador de liga:**
  - La pestaña **Eventos pasa a ser Highlights** (los enlaces viejos `?tab=events` abren Highlights).
  - **Trayectoria** al 50 % / 50 %.

### Añadido

- **Caja Perfil del jugador** (componente común `src/features/player/components/PlayerProfileCard.jsx`, usado por el
  jugador de liga y el de selección), en este orden: Nombre, Apellido, Fecha de nacimiento, Lugar de nacimiento,
  Nacionalidad, Segunda nacionalidad, Copas internacionales con selección mayor, Copas internacionales juveniles,
  Posición, Número de camiseta, Altura, Peso, Pie preferido, Contrato, Representante / Agente, Estado civil, Hijos,
  Clubes anteriores, Email, Teléfono móvil.
  - **Wikidata** (nuevo script `scripts/players/3-wikidata.mjs`, encadenado en `pnpm data:players`): nombre (P735),
    apellido (P734), nacionalidades (P27 / P1532, ISO alfa-2), peso (P2067), cónyuge (P26) e hijos (P1971 / P40).
    Cobertura sobre 1.000 artículos: nombre 473, apellido 208, nacionalidades 815 (57 con doble), peso 77, casado 1,
    hijos 0.
  - **Copas internacionales:** partidos con la absoluta y con las juveniles (U17–U23, olímpica) de Wikipedia. Las
    selecciones "A'" (solo liga local) no cuentan como absoluta.
  - **Clubes anteriores:** trayectoria de Wikipedia, del más reciente al más antiguo.
  - **Agente:** el agente generado del país que lo tiene como cliente (`agentOfPlayer` en `mockAgents.js`, mismo
    reparto que la ficha del agente), con enlace.
  - **Jugador de selección / en el extranjero:** misma caja. Reales: nombre, nacimiento, posición, dorsal y partidos con
    la absoluta (su convocatoria). Si juega en una liga africana con artículo, también sus datos de Wikipedia /
    Wikidata y su agente (`src/features/nationalTeams/data/nationalPlayerProfile.js`).
- **Tabla de partidos común** (`src/features/country/components/MatchesTable.jsx`), usada en **Partidos completos** del
  jugador y en **Partidos** del entrenador:
  - Filtros: desde / hasta (calendario), buscar rival, resultado, local / visitante y los propios de cada ficha
    (rol del jugador). "Más filtros": minutos, aportación y nota (jugador); portería a cero, goles a favor y sistema
    (entrenador). "Limpiar filtros".
  - Todas las columnas se ordenan; paginación con filas por página (10 / 25 / 50).
  - **Acordeón:** al pulsar una fila se despliega el detalle de ese partido (uno abierto a la vez). Jugador: rol,
    minutos, nota, goles, asistencias, disparos, pases clave, regates, duelos, entradas, intercepciones, pases y
    precisión, e incidencias con el minuto. Entrenador: sistemas de los dos equipos, posesión, tiros, córneres,
    faltas, precisión de pase e incidencias.
- **Temporada del jugador:** filas en acordeón con el mismo detalle.
- **Highlights del jugador** (`src/features/player/data/playerHighlights.js`): Informe de vídeo automático, Mejores
  acciones y 19 categorías (goles, asistencias, pases, centros, pases clave, disparos, aceleraciones, duelos
  defensivos, defensa 1 contra 1, intercepciones, despejes, entradas, posicionamiento defensivo, movimientos sin balón,
  profundidad de cobertura, duelos aéreos, duelos por balón suelto, faltas y saques de banda).
  - Ordenadas por lo que más destaca el jugador frente a los de su posición; "Punto fuerte" si está entre los mejores.
  - Se ocultan las que no corresponden a su posición (un portero no tiene desmarques ni centros).
- **Vídeo del partido:**
  - Icono 🎬 (`src/components/atoms/VideoLink.jsx`) en Temporada, Partidos completos, Partidos del entrenador,
    Resultados del club y resultados de liga.
  - Lleva a la nueva sección **Vídeo del partido** de la ficha del partido (`#video`).
  - Sin vídeos todavía, muestra el reproductor con el marcador y "El vídeo de este partido aún no está disponible";
    acepta `src` en cuanto la API los tenga.

### Datos generados (sin fuente; buscar y reemplazar cuando la API los tenga)

- **Peso:** IMC 21,5–24,5 sobre la altura, si Wikidata no lo tiene. Lista `mock` en `playerProfile`.
- **Contrato, email y móvil:** email con dominio reservado `.example` y móvil con ceros. Igual en
  `nationalPlayerProfile`, que además genera altura, peso y pie.
- **Agente:** generado, como en el directorio de agentes.
- **Clips de Highlights:** partido, minuto y duración. Goles y asistencias usan las jugadas reales. Las categorías con
  estadística usan sus totales; centros, despejes, posicionamiento, desmarques, cobertura, duelos aéreos, balón
  suelto, faltas y saques de banda son generadas por posición.
- **Nunca se inventan** (salen "—" sin dato real): segunda nacionalidad, estado civil, hijos, internacionalidades sin
  artículo y clubes anteriores del jugador de selección.

### Tests

- 698 tests unitarios (de 683), lint sin errores. Nuevos: `playerProfile.test.js`, `playerHighlights.test.js`,
  `nationalPlayerProfile.test.js` y casos de filtros, orden, paginación, acordeón y vídeo en las fichas de jugador y
  entrenador.

## 2026-10-06 — Legibilidad de textos pequeños

### Cambiado

- **Ningún texto baja de 11px.** Nuevas variables en `src/styles/design-system.css`:
  - `--fs-2xs` 11px (antes 8–9px).
  - `--fs-xs` 12px (antes 10px).
  - `--fs-sm` 12px (antes 11px).
  - Se usan en 77 reglas CSS y en 179 tamaños en línea de 75 componentes.
- **Etiquetas en mayúsculas:** menos espacio entre letras (`--ls-label`).
- **Gris secundario (`--text3`) más legible:** contraste mínimo 6.0:1 en oscuro y 6.8:1 en claro.
- **Dorado del tema claro más oscuro** para badges y estados.
- **Gráfico polar del club:** etiquetas más grandes, partidas en dos líneas y agrandadas en móvil (≥ 11px en pantalla).
- **Para volver atrás:** los valores anteriores están en el comentario sobre las variables.

## 2026-10-05 — Navegación en 5 secciones

### Cambiado

- **Barra principal:** pasa de 9 entradas, más la barra "Explorar" con otras 5, a **5 secciones**:
  - Competiciones (desplegable en 3 columnas: ligas nacionales, selecciones y clubes).
  - Equipos, Jugadores, Datos y Noticias.
  - Las opciones están en `src/components/organisms/navSections.js` (26, sin repetidas).
- **A la derecha de la barra:** buscador más ancho, Membresía como botón y Entrar / Mi panel.
- **Soporte, FAQ y Términos** salen de la barra y van al pie, que enlaza además las 5 secciones.
- **La barra secundaria es de sección:** muestra las opciones de la sección en la que se está (por ejemplo, en Datos:
  Partidos · Estadísticas · Comparar · Valor de mercado · Traspasos). En Competiciones muestra una versión corta.
  Fuera de las 5 secciones no aparece.
- **Móvil:** las 5 secciones son acordeones y el panel tiene fondo sólido (antes se leía la página de detrás).
- **Rutas duplicadas redirigidas:**
  - `/club-international` → `/international?kind=club` (la portada filtra por `?kind=`).
  - `/national-squad` → `/national-teams`.
  - `/league` → `/leagues`.
- **Jugadores** (`/player`): mientras la API no tenga jugadores, muestra los de FAS (plantillas de las ligas africanas e
  internacionales en el extranjero) con búsqueda y filtros, en vez de una tabla vacía.

### Copia de la navegación anterior

- Barra, "Explorar" y pie anteriores copiados tal cual en `src/components/organisms/legacy-nav/`, con sus tests.
- Para volver a ellos: `VITE_NAV=legacy` en el entorno (o `DEFAULT_NAV = "legacy"` en `src/config/navigation.js`).
  Instrucciones en `legacy-nav/README.md`.

## 2026-10-05 — Árbitros FIFA y CAF

### Añadido

- **Ámbito de cada árbitro (FIFA / CAF)** con datos reales:
  - **FIFA:** el oficial está en la lista FIFA de árbitros internacionales de su federación.
  - **CAF:** la CAF lo ha designado en sus competiciones (AFCON, clasificación AFCON, CHAN, WAFCON, Champions League,
    Copa Confederación). La clasificación al Mundial la designa la FIFA: cuenta como partido internacional, no como
    CAF.
  - Fuente: el árbitro de cada partido en ESPN, cruzado con la lista FIFA por nombre (con tolerancia de una letra).
    Script `scripts/international/3-officials.mjs`, encadenado en `pnpm data:international`.
  - Resultado: 500 partidos con árbitro y 96 oficiales con designaciones internacionales, de los que 79 tienen
    designaciones CAF. Los datos van a `cafAppointments.json` y al campo `referee` de cada partido.
- **Lista de árbitros por país:** columna FIFA / CAF, filtro "FIFA + designados por la CAF" y recuento por país.
- **Ficha del árbitro:**
  - Insignias FIFA / CAF y el ámbito en la cabecera.
  - Partidos internacionales reales en la cifra y en la pestaña Partidos.
  - En la pestaña Competiciones, las competiciones reales que ha dirigido (con logo y enlace) en lugar de una lista
    genérica.
- **Partidos de cada competición internacional:** muestran el árbitro, enlazado a su ficha.
- `.cache/` (intermedios de los scripts de datos) añadido a `.gitignore`.

## 2026-10-05 — Extranjero, traspasos, noticias y valor de mercado con datos de FAS

Las cuatro secciones mostraban listas fijas de ejemplo con nombres de jugadores reales y hechos inventados
(premios, rumores, valores). Ahora salen de los datos de FAS, con el diseño del resto de la web: cabecera de cifras,
pestañas (`?tab=`), mosaicos y enlaces a cada ficha.

### Añadido

- **Jugadores africanos en el extranjero** (`/abroad`, `/abroad/:region`, `?gender=women`):
  - Datos: los convocados reales de las 54 selecciones cuyo club juega fuera de África (775 hombres y 317 mujeres),
    clasificados por el país de su club (`abroad/data/hosts.js`).
  - Pestañas: Resumen (destinos con banderas, regiones, selecciones y los más valiosos), Jugadores (mosaico con
    filtros por selección, país y posición), Selecciones y Clubes.
  - Banderas de los países de destino con `pnpm data:abroad` (flagcdn, dominio público).
- **Ficha del convocado** (`/national-teams/:iso/player/:slug`):
  - Datos reales de la convocatoria: nacimiento, partidos y goles internacionales, dorsal, club y país.
  - Pestañas: Resumen, Selección, Competiciones y Su club.
  - Los mosaicos de la convocatoria de cada selección enlazan ahora a esta ficha.
- **Valor de mercado** (`/market-value`):
  - Ranking de todos los jugadores de FAS: plantillas de las ligas africanas y convocados en el extranjero.
  - Pestañas: Resumen (top 20, valor por nacionalidad y por liga), Jugadores (con filtros), Clubes y Selecciones.
  - Si la API tiene jugadores con valor, su ranking va primero.
  - Los valores son generados y deterministas. En los del extranjero pesan la liga, el club, la edad, los partidos
    internacionales y la posición.
- **Traspasos** (`/transfers`):
  - Todos los traspasos de los jugadores de las ligas africanas, los mismos que muestran las fichas de jugador y la
    pestaña Traspasos de cada club. Trayectorias reales de Wikipedia cuando las hay; importes generados.
  - Cabecera de la temporada 2026.
  - Pestañas: Resumen, Todos (filtros por liga, año y tipo), Clubes y Países.
- **Noticias** (`/news`, `/news/:id`):
  - Generadas solo con hechos reales de FAS: campeones, jornadas jugadas, próximas rondas y fases de grupos (ESPN), y
    líderes de liga (Wikipedia).
  - Cada noticia tiene su artículo con los partidos, los enlaces a la competición, la clasificación o el club y más
    noticias.
  - Los artículos de la redacción (panel de admin) se muestran junto a ellas.
- `formatEuros` muestra miles de millones (`€7.08B`). La entrada de menú Australia pasa a llamarse Oceanía.

### Eliminado

- Datos fijos de ejemplo de las cuatro secciones (`abroadData.js`, `AbroadRegionPage`).
- Los 7 artículos de ejemplo del store de noticias, que atribuían hechos falsos a personas reales.

## 2026-10-05 — Competiciones internacionales con datos reales

### Añadido

- **Datos reales de ESPN** con `pnpm data:international` (`scripts/international/1-fetch.mjs` →
  `src/features/competitions/data/international.json`, logos en `public/logos/competitions/`): AFCON 2025,
  clasificación AFCON 2027, clasificación africana al Mundial 2026, CHAN 2024, WAFCON 2026, y CAF Champions League
  y Copa Confederación (2025-26 y 2026-27). Incluye partidos, rondas, penaltis, estadios y clasificaciones de grupo.
  Las selecciones se enlazan por ISO. Los clubes se enlazan con los de nuestras ligas por nombre, con alias y el país
  del estadio para desempatar. Los clubes sudaneses juegan como locales en Libia y van por alias. Los equipos que no
  están en nuestras ligas quedan sin enlace.
- **Ficha de competición** (`/international/:code`, ruta genérica; las páginas anteriores la reutilizan):
  - **Cabecera** con el estilo de club y selección: equipos, partidos, goles, media, fase, fechas, el campeón
    (calculado de la final, ida y vuelta y penaltis incluidos) y un selector de edición (`?ed=`).
  - **Pestañas**: Resumen (final, próximos partidos, últimos resultados, ficha y mejor ataque), Grupos, Partidos por
    ronda (`?round=`), Eliminatorias (cuadro) y Equipos (mosaico de escudos con la ronda alcanzada).
  - Cada equipo enlaza con su selección (`?gender=women` en WAFCON) o con su club.
  - Si la API tiene la edición con sus fases, se muestran en el Resumen.
- **Portadas** `/international` y `/club-international`: mosaico de competiciones con su edición y la tabla de
  últimos campeones.
- **Conexiones**:
  - Pestaña **Competiciones** en la ficha de selección.
  - Pestaña **Continental** en la ficha de club, que solo aparece si el club ha jugado la CAF.
  - En las dos: ronda alcanzada, balance, partidos y grupo con el equipo resaltado.
  - Clasificación AFCON y WAFCON añadidas al menú.
- Nombres de selecciones traducidos (Morocco → Marruecos) y traducciones en los 5 idiomas.
- **Logos de competición** que ESPN no tiene (CHAN, WAFCON, Copa Confederación), sacados de Wikipedia con
  `scripts/international/2-logos.mjs`. La clasificación AFCON usa el logo de la AFCON.
- **Nunca iniciales**:
  - Ligas, competiciones y academias sin logo muestran el logo de la CAF (`public/logos/competitions/caf.png`).
  - Los clubes sin escudo muestran el de la federación de su país y, si no hay, el de la CAF. Aplica a `ClubCrest`,
    `EntityLogo`, los mosaicos y la ficha de club de la API.
  - Los clubes de la CAF que no tienen estadio en ESPN llevan su país fijado en el script, para mostrar su escudo de
    federación.

### Eliminado

- Grupos, sorteos y campeones fijos (de ejemplo) de las páginas de AFCON, CHAN, Mundial y CAF.

## 2026-10-04 — Países, clubes y globo; fichas de árbitro y academias

### Añadido

- **Ligas y equipos reales por país** (`/country/:slug`): los 54 países tienen su primera división real con la
  lista de equipos (908 clubes, con ciudad y grupo/conferencia cuando la liga se juega así) y el nombre de la
  2.ª división. Fuente: Wikipedia, consultada el 2026-10-04 (`src/features/country/data/countryLeagues.js`); cada
  liga muestra la temporada de la lista y enlaza a su fuente. Las tarjetas de división salen de esos datos y
  abren la vista **"Equipos por liga"** (`/country/:slug/league/:league`, marcada como Datos de ejemplo), con
  pestañas por liga y los clubes con su entrenador. Si la API ya tiene competiciones del país, mandan las de la API.
- **Ficha de club de cada país** (`/country/:slug/club/:club`): liga, grupo, temporada, ciudad, entrenador y
  plantilla por posición (dorsal, nacionalidad, capitán, cedidos) para los 908 clubes. Entrenadores y plantillas
  reales extraídos de Wikipedia con `pnpm data:squads` (`scripts/club-squads/`): 461 clubes de 53 países con
  datos, 451 entrenadores y 183 plantillas (4.887 jugadores). Sin fuente pública, la ficha muestra "pendiente" en
  lugar de inventar. Se cargan por país bajo demanda (`src/features/country/data/squads/<iso>.json`), fuera del
  bundle principal. La tabla de entrenadores de la página del país usa los de sus clubes.
- **Ficha de árbitro** (`/referees/:id`): perfil real (federación, escarapela, FIFA, división, ciudad, edad,
  estado), partidos dirigidos enlazados a cada partido (`refereeMatchHistory`), medias y evaluaciones
  (`refereeEvaluationSummary`, `refereeEvaluations`). Certificaciones como datos de ejemplo. Los nombres del
  directorio `/referees` enlazan a la ficha.
- **Academias**: `/academies` pasa de una página fija a un directorio (6 academias de ejemplo) con filtro por
  inicial, búsqueda y país; `/academies/:id` es la ficha con datos, staff, categorías por edad seleccionables y
  plantilla de cada categoría. Todo marcado como **Datos de ejemplo** hasta que la API tenga academias.
- **Banderas en el globo** (portada), solo en hover: al pasar el ratón por un país se eleva y **su bandera cubre
  todo el país** (textura de 320 px de `public/flags/320/`, recortada por su forma). Los 5 países isla sin
  polígono (Cabo Verde, Comoras, Mauricio, Seychelles, Santo Tomé) llevan un punto que se convierte en su bandera
  y abre su página. Banderas en PNG locales (`public/flags/`) porque los emojis de bandera no se ven en Windows.
  La cámara ya vuela a cualquiera de los 54 países (antes solo a 30).
- **Menú "Inicio" organizado por país** (selector con los 54 países y URL compartible `?country=<ISO>`; lo que
  aún no tiene datos aparece como "pendiente"):
  - **Ligas y clasificaciones** → nueva `/leagues`: competiciones de la API con clasificación y tabla de los 54
    países con su 1.ª y 2.ª división, clubes y temporada.
  - **Equipos y clubes** (`/club`): clubes de la API + clubes de cada país por liga (908), con entrenador.
  - **Jugadores** (`/player`): jugadores de la API + jugadores por país (4.887), filtrables por club y posición.
  - **Entrenadores** → nueva `/coaches`: entrenadores de la API + los 451 entrenadores de clubes por país.
  - **Árbitros**: lista oficial FIFA de árbitros internacionales 2026 de las 54 federaciones (932 oficiales,
    261 mujeres): árbitros, asistentes, VAR, futsal y fútbol playa, con año de internacionalidad, y filtros por
    **sexo** y función (`pnpm data:referees`, fuente inside.fifa.com).
  - **Academias**: las 6 academias inventadas se sustituyen por 34 academias reales de 16 países (Wikipedia):
    sede, fundación, fundador, web y **sexo** de sus jugadores (masculina, femenina, mixta o sin especificar), y sus
    **divisiones y categorías**: competiciones en las que juegan (15), categorías por edad U13–U21 (9, sin contar
    las menciones a selecciones o mundiales), plantilla actual (5) y enlace a su primer equipo en la liga del país
    (5). Filtros por país, sexo y categoría (`pnpm data:academies`). Los demás países, pendientes.
  - **Selecciones nacionales** → nueva `/national-teams` (menú "Selección nacional"): selección **masculina y
    femenina** de los 54 países (Wikipedia): apodo, federación, seleccionador, capitán, ranking FIFA actual / mejor /
    peor, primer partido, mayor victoria y derrota, palmarés en Copa Africana, Mundial y otros torneos, y
    convocatoria actual (dorsal, edad, partidos, goles y club). Ficha en `/national-teams/:iso` (`?gender=women`).
    La tarjeta de selección de la página de país deja de ser la de Camerún para todos y muestra la real
    (`pnpm data:national-teams`).
  - **Escudos de las selecciones**: escudo de la federación de cada selección (masculina y femenina) en el
    listado `/national-teams`, en la ficha de cada selección y en la tarjeta de selección de la página de país. Wikipedia
    pone la bandera en lugar del escudo en muchas selecciones; entonces se toma el logo del artículo de la federación.
    53 de 54 países (Madagascar: sin escudo publicado, se muestra la bandera) (`pnpm data:national-crests`).
    **Academias** pasa al final del menú "Inicio", debajo de Fútbol femenino, y en la página de país va justo después de
    Fútbol femenino, antes de Selección nacional.
  - **Logos de ligas y academias** (Wikipedia en inglés y, para lo que falta, en francés, portugués, árabe, español…;
    `pnpm data:logos`): 23 de las 54 primeras divisiones y 20 academias. Lo que no tiene logo publicado lleva el
    **escudo de la federación de su país** (como las copas nacionales en los portales de datos), o la bandera si el
    país no tiene escudo (Madagascar). Se ven en las tarjetas de división y la tabla de equipos de la página de país,
    en `/leagues`, en la vista de la liga, en `/academies`, en la ficha de academia y en las academias del país.
  - **Página de país en mosaico de escudos**: las divisiones (masculinas, femeninas y las que vienen de la API) y las
    academias pasan de tarjetas de texto a escudo grande sobre recuadro claro, con la temporada (o el año de fundación)
    debajo del escudo y el nombre fuera (`CrestTile`). Las ligas sin listado de clubes se ven atenuadas; el resto del
    detalle (división, nº de clubes, clasificación, categorías) queda en el texto emergente.
  - **Selecciones nacionales en la página de país**: la tarjeta de la selección pasa a mosaico de escudos (selección
    masculina y femenina, con su ranking FIFA debajo del escudo) bajo el título de la federación; seleccionador, capitán y
    palmarés quedan en el texto emergente y en la ficha. "Cifras del país" pasa a ancho completo.
  - **Vista de liga en pestañas** (`/country/:slug/league/:league`): Equipos por liga (por defecto) · Clasificación ·
    Próximos partidos · Actividad reciente, en la columna izquierda; Máximos goleadores, Máximos asistentes y Más
    minutos quedan fijos a la derecha. La pestaña va en la URL (`?tab=standings|fixtures|results`): "Ver clasificación"
    de `/leagues` abre la clasificación y "Ver todo" de partidos vuelve a su pestaña. Ligas sin clasificación
    publicada: aviso de pendiente en su pestaña. Próximos partidos y Actividad reciente muestran ahora 10 partidos.
    Los equipos de la pestaña "Equipos por liga" pasan también a mosaico de escudos (ciudad debajo del escudo;
    entrenador y nº de jugadores en el texto emergente). Sin escudo, iniciales sobre fondo blanco.
  - **Cabecera de la ficha de club** (`/country/:slug/club/:club`): escudo, nombre y liga; partidos jugados, tendencia
    de los 5 últimos (cada círculo abre el partido), goles a favor y en contra con la diferencia, victorias, empates y
    derrotas (casa - fuera) y **sistema principal** dibujado sobre el campo con el color de la camiseta del club. Todo
    sale de sus partidos (ESPN o generados cuadrando con la clasificación real), así coincide con la clasificación y
    con sus resultados. Sistema: el más usado en sus alineaciones reales (ESPN) o, si no hay, uno propio por club
    (`formationOf`) que usan también sus alineaciones generadas y la ficha de su entrenador (antes todos los partidos
    generados eran 4-3-3 y el entrenador tenía otro sistema aparte).
  - **Perfil del equipo** en la ficha de club (antes de Detalles y Plantilla): gráfico polar (o de barras) con la
    posición del club frente a su liga en 13 métricas y tabla con total, rango, media por partido, media y máximo de la
    liga. Goles, encajados, asistencias, disparos, a puerta y a puerta recibidos salen de sus partidos (ESPN cuando los
    hay); centros, regates, duelos, remates de cabeza, pases clave y pérdidas, que ninguna fuente publica, se generan
    en `completeMatch` (semilla propia, sin cambiar los demás valores) y se ven también en el resumen de cada partido.
  - **Ficha de club en pestañas** (`?tab=`): **Resumen** (perfil del equipo y, al lado, detalles del club y estadio e
    identidad) · **Plantilla** (mosaico con fotos) · **Partidos** (próximos, si ESPN los publica, y todos los resultados)
    · **Estadísticas** (total, por partido, en casa y fuera, porterías a cero) · **Traspasos** (llegadas y salidas a
    partir de la trayectoria de los jugadores de la liga, con balance; mismos importes que la ficha de cada jugador) ·
    **Liga** (su puesto, puntos y balance en la clasificación real, y el resto de clubes en mosaico) · **Multimedia**
    (jugadas de gol, que abren el partido, y fotos de sus jugadores).
  - **Plantilla en mosaico con fotos** (ficha de club): cada jugador es un recuadro con su foto, dorsal, posición,
    capitán, nombre, nacionalidad (con bandera si es africana), valor y cesión, agrupados por posición; abre su ficha,
    que también muestra la foto. 242 fotos libres de Wikimedia Commons (imagen del artículo o P18 de Wikidata,
    `pnpm data:player-photos`); autor y licencia en el texto emergente de la foto, como pide CC BY-SA. Sin foto,
    silueta con la camiseta del club.
  - **Cabecera de la ficha de jugador** (mismo estilo que la del club): foto, dorsal, nombre, club, posición,
    nacionalidad, edad, valor y capitán; partidos (titular - suplente), tendencia de sus 5 últimos partidos, minutos,
    goles y asistencias (por 90'), tarjetas, y su puesto resaltado sobre el sistema principal del club. Mismos datos
    que sus partidos (`seasonStats`); la tarjeta "Temporada" deja solo la lista de partidos.
    A la derecha, dos campos: **posición** (solo su punto en el sistema del club) y **mapa de calor** (generado:
    ninguna fuente lo publica; centrado en su puesto con el reparto típico de su posición, determinista y más denso
    con más minutos; vacío si no ha jugado).
  - **Ficha de jugador en pestañas** (`?tab=`): **Resumen** (perfil polar/barras frente a los jugadores de su posición
    en la liga con al menos 90' y, al lado, datos y contrato) · **Temporada** (sus partidos de la temporada) · **Partidos completos** (rol, minutos, goles,
    asistencias, tarjetas y nota) · **Eventos** (goles, asistencias, tarjetas y cambios con su minuto) · **Estadísticas**
    (total, por partido, por 90', casa y fuera) · **Trayectoria** (clubes y selección) · **Traspasos** (a partir de su
    trayectoria: tipo e importe) · **Multimedia** (sus jugadas de la temporada, que abren el partido, y su foto).
    Disparos, pases clave, regates, duelos, entradas, intercepciones, pases y la nota se generan por jugador y partido
    en `clubSeason` (semilla propia), así cuadran en todas las pestañas y en el ranking de la liga; los importes de
    traspaso también son generados.
  - **Selecciones, academias y fútbol femenino con el mismo diseño que club y jugador** (cabecera con cifras,
    pestañas `?tab=` y mosaicos):
    - **Selecciones**: directorio en mosaico de escudos por ranking FIFA; ficha con cabecera (ranking actual, mejor y
      peor, Copa Africana, Mundial, convocados y títulos continentales) y pestañas Resumen · Convocatoria (mosaico; foto
      si la jugadora o el jugador juega en una liga africana con foto libre, y enlace a su club) · Palmarés · Multimedia.
    - **Academias**: directorio en mosaico de logos (mismos filtros); ficha con cabecera (fundación, categorías,
      jugadores, competiciones, primer equipo y cuadro de categorías U7–U21) y pestañas Resumen · Plantilla ·
      Categorías · Más del país.
    - **Fútbol femenino**: datos reales nuevos (`pnpm data:women-leagues`): la liga femenina de 48 de los 54 países
      (Wikipedia / Wikidata) con su campeona, logo (9) y clubes cuando la fuente los lista (Nigeria, Sudáfrica,
      Zambia, Marruecos). Página con cabecera (ligas, selecciones, jugadoras convocadas, mejor ranking FIFA, última
      campeona de África, máxima goleadora y país con más títulos) y pestañas Resumen · Ligas · Selecciones ·
      Campeonas · Jugadoras (1.192 convocadas de las selecciones, por goles). Se retiran las 3 ligas y 3 goleadoras
      escritas a mano. La sección Fútbol femenino de cada país muestra su liga real.
    - **Gráficos de perfil** (polar/barras + tabla, como en club y jugador): la selección frente a las demás
      selecciones africanas de su sexo (ranking FIFA actual y mejor, Copa Africana, títulos, Mundiales, otros títulos,
      años de historia, internacionalidades y goles de la convocatoria, % fuera de África) y la academia frente a las
      demás (años, categorías, categoría más joven y mayor, competiciones, primer equipo, plantilla publicada).
    - **Fútbol femenino con el mismo recorrido que el masculino** (país → liga → club → jugadora): la liga femenina de
      cada país entra en sus ligas (`leaguesFor`, id `<iso>-w1`, `gender: "women"`) y usa las mismas vistas de liga
      (equipos, clasificación, partidos, líderes), club (cabecera, perfil, plantilla, partidos, estadísticas, traspasos,
      liga, multimedia) y jugadora. Clubes reales donde la fuente los lista (Nigeria, Sudáfrica, Zambia, Marruecos); en
      el resto, la campeona real y las secciones femeninas de los clubes de la 1.ª masculina (generadas). Plantillas:
      internacionales reales cuyo club es ese club y, el resto, nombres combinados de internacionales del país (nunca una
      persona real). Valores de mercado y alturas a escala del fútbol femenino; la ficha del club dice "Femenino". Los
      directorios masculinos (clubes, entrenadores, ligas…) no cambian. Resumen de un país en /women: gráfico, ficha,
      récords y palmarés de su selección; "Máximas goleadoras" es una pestaña.
    - **Fútbol femenino por país** (`?country=`): con un país elegido, la cabecera, el resumen (gráfico de su
      selección, su liga y sus jugadoras) y todas las pestañas muestran solo ese país.
  - **Fichas de árbitro, entrenador y agente con el diseño de la del jugador** (cabecera `PersonHeader` con cifras,
    pestañas `TabBar` con `?tab=` y gráfico de perfil):
    - **Árbitro FIFA**: temporada (partidos, amarillas, rojas, penaltis), años de internacional y categoría; pestañas
      Resumen (perfil frente a los oficiales africanos de su función) · Partidos · Competiciones · Colegas del país.
    - **Entrenador**: balance de su equipo (G-E-P casa/fuera, % de victorias, goles) y su sistema sobre el campo;
      pestañas Resumen (perfil frente a los entrenadores de su liga) · Partidos · Plantilla (mosaico) · Trayectoria.
    - **Agente**: clientes, valor de la cartera y medio, operaciones, licencia e idiomas, y su cliente más valioso;
      pestañas Resumen (perfil frente a los agentes del país) · Clientes (mosaico) · Operaciones · Colegas.
  - **Academias: una plantilla por categoría**. Cada categoría (U13, U15…) tiene su equipo, con edades de la
    categoría y sin repetir jugadores entre categorías; la plantilla real de la fuente, si la hay, es la de la categoría
    más alta. La pestaña Plantilla filtra por categoría (Todas · U13 · U15…, `?cat=`) y la pestaña Categorías abre la
    plantilla de cada una.
  - **Resumen del club**: "Detalles del club" pasa a nombre del club (con apodo), presidente, propietario, director
    general, fundación, estadio, aforo, colores de la indumentaria, dirección, web, email y teléfono; nueva tarjeta
    "Cuerpo técnico" (entrenador real, enlazado a su ficha, y asistente, preparador físico, entrenador de porteros,
    fisioterapeuta, utilero y encargado del campo). Datos reales de Wikipedia cuando existen; director, staff, email
    (`.example`) y teléfono (prefijo del país y ceros) generados. Lo que había antes se reparte: cifras de la plantilla
    en la pestaña Plantilla, federación/competición/grupo/categoría en la pestaña Liga, y la categoría en la cabecera.
    Desaparece la tarjeta "Estadio e identidad".
  - **Contraste (WCAG AA)**: auditoría con axe en 17 páginas y los dos temas: de 182 elementos con contraste
    insuficiente a 0 (solo queda la marca de agua decorativa del país). Tema claro: verde `#00703a`, dorado `#866000`,
    rojo `#b81f2e`, azul `#1f5bb8` y texto terciario `#4e5d72` (≥ 4,5:1 sobre todas las superficies). Tema oscuro: rojo
    `#ff5a63` y texto terciario `#7d95b3`. Nuevos `--green-fill` / `--gold-fill` para fondos con texto oscuro (botones
    activos, capitán, categorías), que conservan los tonos vivos. Insignia atenuada más legible y recuadros
    "pendiente" con el escudo atenuado pero el texto con contraste completo.
  - **Fecha de nacimiento** en la ficha de jugador y de entrenador en formato día/mes/año (`17/12/1988`), igual en
    todos los idiomas (`formatDayMonthYear`, sin desfase de zona horaria).
  - **Corregido**: el subtítulo de Fútbol femenino decía "avaladas por la FECAFOOT" (Camerún) en todos los países;
    ahora nombra la federación de cada país.
  - **Clasificaciones por liga**: tabla real de la 1.ª división de 38 países (Wikipedia, `pnpm data:standings`) en
    la vista de la liga (`/country/:slug/league/:league`): posición, escudo, PJ, G, E, P, GF, GC, DG, Pts, marcas
    (campeón, descendido...), zonas de clasificación/descenso con su leyenda, racha de los últimos 5 partidos (cuando
    la fuente la publica), fecha de actualización, fuente original y criterios de desempate. Todas las fases de la
    temporada (regular, play-offs, grupos) y, si la de 2026 acaba de empezar, también la temporada anterior. `/leagues`
    enlaza "Ver clasificación" y las tarjetas de división del país lo indican. Los 16 países sin fuente, pendientes.
  - **Líderes junto a la clasificación** (vista de liga): tarjetas "Máximos goleadores", "Máximos asistentes" y
    "Más minutos" con su top 5 y "Ver todo" → `/country/:slug/league/:league/{scorers|assists|minutes}` (ranking
    completo con filtro por equipo); cada jugador abre su ficha. Se cuentan sobre los partidos de cada club (los mismos
    de las fichas y los resúmenes), en la temporada en curso; goleadores reales de Wikipedia cuando son de esa
    temporada. Las asistencias (ninguna fuente las publica) se generan en cada gol y aparecen en el resumen del partido
    y en la ficha del jugador. En móvil las tarjetas pasan debajo de la tabla.
  - **Ficha de jugador** (`/country/:slug/club/:club/player/:player`, enlazada desde la plantilla del club, el
    listado de jugadores por país y la cartera de cada agente): perfil, contrato y valor, estadísticas de la temporada
    con sus partidos (calculadas sobre los partidos del club: reales en Sudáfrica, generados en el resto, coherentes
    con los resúmenes), trayectoria en clubes y selección. Datos reales de 1.044 jugadores (Wikipedia,
    `pnpm data:players`); lo que falta, generado por jugador (`playerProfile.js`).
  - **Agentes por país** (`/agents?country=`) y **ficha de agente** (`/agents/:iso/:id`): no hay fuente
    reutilizable, así que se generan entre 3 y 7 agentes por país (nombres del país que no coinciden con ninguna
    persona real de la lista, agencia, licencia FIFA, idiomas, especialidades) con una cartera de jugadores reales de
    la liga (cada jugador con un solo agente) y operaciones recientes (`mockAgents.js`). La página de país los lista.
  - **Academias: filtro por categoría**: las categorías generadas siguen perfiles (base, formación, juvenil, élite)
    para que el filtro discrimine; contador de resultados, "Quitar filtros" y categorías de cada tarjeta clicables.
  - **Ficha de entrenador** (`/coaches/:iso/:club`, enlazada desde el directorio y la página de país): perfil,
    club actual con su posición y balance reales en la liga, últimos resultados, trayectoria como entrenador y
    como jugador. Reales para 143 entrenadores (Wikipedia + Wikidata, `pnpm data:coaches`); lo que falta, generado
    por entrenador sin repetir (`coachProfile.js`).
  - **Ficha de árbitro FIFA** (`/referees/fifa/:iso/:slug`, enlazada desde la lista FIFA y la página de país): datos
    reales de la lista FIFA (funciones, internacional desde, sexo) y, generados por oficial y coherentes con ellos,
    año de nacimiento, categoría, profesión, estadísticas de la temporada, competiciones y últimos partidos
    (`refereeProfile.js`).
  - **Academias en los 54 países**: 24 academias reales más desde Wikidata (58 reales) y academias generadas hasta
    tener entre 3 y 6 por país (285 en total), con nombres en el idioma del país, ciudades reales y sin repetir.
    Los campos que la fuente no da (sede, fundación, sexo, categorías, competiciones, club asociado, plantilla con
    nombres del país) se generan (`mockAcademies.js`).
  - **Sin "Datos de ejemplo"**: se quitaron de todas las vistas la etiqueta, los asteriscos y la nota al pie (a
    petición del equipo). Los valores generados siguen marcados en el código (`demo` / `mock`) para sustituirlos
    cuando la API los tenga.
  - **Valor de cada jugador** en la plantilla del club de liga, y valor de la plantilla = suma de sus jugadores.
    No hay fuente reutilizable: valores generados por jugador (`playerValue`, según liga y posición).
  - **Resultados del club y resumen de cada partido**: tarjeta "Resultados" en la ficha del club,
    `/country/:slug/club/:club/results` (todos) y `/country/:slug/club/:club/match/:id` (marcador, incidencias,
    estadísticas y alineaciones). Reales de ESPN cuando el club tiene partidos (Sudáfrica 2026–27 con estadísticas y
    alineaciones reales; otras 6 ligas, solo marcador). Si no, partidos generados que cuadran con su fila real de
    la clasificación (PJ, G, E, P, GF, GC); goles, tarjetas, estadísticas y alineaciones generados (con jugadores de
    las plantillas reales) cuando la fuente no los da (`data/clubMatches.js`). La actividad reciente de la liga
    también enlaza al resumen.
  - **Ficha del club de liga**: tarjetas "Detalles del club" (federación, competición, entrenador, categoría, nº de
    jugadores, edad media, nacionalidades, valor de la plantilla) y "Estadio e identidad" (nombre completo, apodo,
    presidente, fundación, estadio, aforo, equipación local y visitante con sus colores, web, dirección), con datos
    reales de Wikipedia y Wikidata (`pnpm data:club-identity`). Edad media, valor, web y dirección sin dato real
    usan un valor de ejemplo marcado con asterisco; el resto de campos sin dato, "Pendiente".
  - **Goleadores, próximos partidos y actividad reciente** en la vista de la liga (resumen de 5) y vista completa
    `/country/:slug/league/:league/{scorers|fixtures|results}` (pestañas; partidos por día con goles, expulsiones y
    estadio; filtro por equipo). Goleadores: Wikipedia (13 ligas) o calculados con los goles de cada partido de ESPN
    (Sudáfrica). Partidos: API pública de ESPN (`pnpm data:matches`) para Sudáfrica (2026–27, con calendario) y la
    última temporada que ESPN tiene de Nigeria, Ghana, Kenia, Uganda, Zambia y Zimbabue; se usa por decisión del
    equipo (la API no autoriza expresamente su reutilización). El resto de ligas, "pendiente". Ninguna vista muestra
    la fuente de los datos ni enlaces a Wikipedia, ESPN o FIFA (liga, club, academia, selección, árbitros, agentes,
    entrenadores), a petición del equipo; las fuentes quedan documentadas en los README de `scripts/` y en los datos.
  - **Escudos de clubes**: 391 clubes de 52 países tienen escudo (miniatura de 96 px del infobox de Wikipedia
    en `public/crests/<iso>/<club>.png`, `pnpm data:crests`). Aparecen en las tarjetas de equipos por liga, el
    listado de clubes por país, la cabecera y "Otros clubes" de la ficha del club y las tablas de entrenadores y
    jugadores; sin escudo, iniciales del club. **Licencias**: 363 son logos no libres que Wikipedia aloja bajo
    "uso legítimo" y el resto son libres (CC / dominio público). Se decidió servirlos con atribución: la ficha del
    club muestra "Escudo: Wikipedia · licencia · ver archivo". Revisar antes de un uso comercial.
  - **Agentes**: filtro por país y enlace al registro oficial de FIFA. No hay fuente pública reutilizable (el
    registro de FIFA exige cuenta y los directorios de terceros prohíben copiar su contenido), así que los países
    sin agentes en FAS se muestran como pendientes.
  - **Fútbol femenino**: tabla de ligas femeninas de los 54 países (las conocidas y el resto pendientes).
- Traducciones de todo lo nuevo en los 5 idiomas.

### Cambiado

- **Globo más grande**: ocupa todo el ancho de su columna y casi todo el alto de la pantalla (antes se quedaba
  fijo en 600×600 porque el `ResizeObserver` nunca llegaba a engancharse). La cámara encuadra África entera según
  la forma de la caja (escritorio, tableta y móvil) y el zoom deja acercarse mucho más.
- **Tooltip del globo**: tarjeta opaca, con letra más grande y más contraste, siempre por encima de las banderas.
- **Ficha de club (API), tarjeta "Detalles del club"**: una sola tarjeta ordenada por bloques, con el presidente
  primero: Club (presidente, entrenador, fundación, estadio, aforo, dirección, web), Competición, Equipación y
  Plantilla. Los valores que la API aún no tiene van marcados con un asterisco y una nota al pie; desaparece la
  tarjeta aparte "Estadio e identidad". La categoría se muestra traducida (Masculino/Femenino).
- La página de país deja de mostrar contenido fijo de Camerún en los demás países: subtítulo, contador de clubes,
  liga femenina, selección (ahora la real), cifras del país (recuentos reales de clubes, jugadores, árbitros FIFA,
  entrenadores y academias), árbitros (lista FIFA del país), academias (las reales del país), entrenadores y
  agentes (pendiente + registro FIFA). La demo de Camerún queda solo para Camerún.
- `/club` sin parámetros muestra el directorio (API + clubes por país) en lugar de la ficha de demostración de
  Canon Yaoundé, que queda para `/club?team=` cuando la API no tiene equipos.
- Nacionalidades de las plantillas normalizadas a código FIFA (la fuente mezclaba "EGY" y "Egypt").

### Accesibilidad

- **Textos grises legibles en toda la plataforma**: `--text2` y `--text3` (etiquetas, subtítulos, fechas,
  metadatos) tenían un contraste de hasta 1,8:1 en modo oscuro y 2,7:1 en claro. Ahora cumplen WCAG AA sobre
  todos los fondos: oscuro `#8aa6c4` / `#7189a8` (6,6:1 y 4,6:1), claro `#44546b` / `#5a6a80` (6,6:1 y 4,7:1).

### Tests

- 147 archivos / 588 tests en verde.

## 2026-10-03 — Operaciones nuevas del backend (158 → 193)

El backend publicó 35 operaciones nuevas, en buena parte respuesta a
`reports/FAS-peticiones-backend-2026-09-28.pdf`. El cliente las usa todas y sus 200 documentos GraphQL validan
contra el schema real.

### Añadido

- **Cuentas (admin)**: tabla real de cuentas (`users`) filtrable por rol y email, con suspender / reactivar
  (`userSuspend`, `userReactivate`). Sin sesión de la API sigue mostrando las cuentas demo.
- **Vínculo cuenta ↔ ficha**: nuevo panel `AccountLinksAdmin` (`teamLinkUser`, `playerLinkUser`, `coachLinkUser`,
  `refereeLinkUser`). Los dashboards usan la ficha vinculada en el servidor (`myTeams`, `myPlayer`, `myCoach`,
  `myReferee`): `ClubDashboard` y `CoachDashboard` muestran club, perfil y plantilla reales; `PlayerDashboard` y
  `RefereeDashboard` la priorizan sobre el vínculo local.
- **Mi cuenta**: perfil (`myProfileUpdate`), cambio de contraseña (`passwordChange`) y MFA (`setupMfa` →
  `verifyMfaSetup`, `mfaDisable`) con sesión de la API.
- **Convocatorias**: `CallUpsAdmin` pasa de Redux a la API (`squadCallUps` + crear, añadir/quitar jugadores y
  publicar); `NationalSquadPage` muestra la última convocatoria publicada.
- **Búsqueda global**: `SearchPage` usa `search` (jugadores, equipos, entrenadores) y `competitionsSearch`, con
  enlaces a cada ficha. `ClubPage` y `CoachPage` aceptan `?team=` / `?coach=`.
- **Estadísticas**: máximos asistentes (`topAssists`) en `LeaguePage` y `StatsHubPage`; racha real por equipo
  (`teamForm`) en la tabla de `LeaguePage`.
- **Admin**: editar y borrar eventos de partido, evaluaciones arbitrales, planes y categorías; nuevo panel
  `MatchLineupsAdmin` (CRUD de alineaciones por partido). Tipo de evento `ASSIST`.
- Traducciones de las secciones y acciones nuevas en los 5 idiomas.

### Páginas públicas con datos reales

Revisión de todas las páginas públicas contra la API con datos: varias mostraban contenido de demostración
aunque la API ya tenía los datos.

- **Ficha de jugador** (`/player/:id`): club y selección enlazados, capitanía, valor de mercado, edad,
  estadísticas de la temporada actual, títulos (`achievements`), partidos internacionales (`internationalCaps`),
  atributos e historial de partidos real (`playerMatchStatistics` de los últimos partidos de su equipo). Antes el
  encabezado, las estadísticas, el palmarés y el historial eran fijos ("SSC Napoli", 38 partidos…).
- **Directorio de jugadores**: búsqueda por nombre, filtros por posición y club, orden por valor/edad; columnas
  de edad y valor de mercado.
- **Clubes**: `/club` es ahora un directorio de clubes reales; `/club?team=` muestra la ficha real (competición,
  posición, balance, racha, entrenador, valor y edad media de la plantilla, plantilla, partidos y medias). Estadio,
  presidente, fundación, web y equipaciones (la API no los tiene) se muestran en una tarjeta aparte marcada
  como **Datos de ejemplo**.
- **Valor de mercado**: la tendencia (sin histórico en la API) sigue visible en una tarjeta aparte marcada como
  **Datos de ejemplo**, debajo del ranking real.
- **Entrenador**: balance y % de victorias calculados con los partidos de su equipo; trayectoria real
  (`coachHistories`).
- **Valor de mercado**: ranking real (top 20 por `marketValue`).
- **Selección**: selector de selecciones y subtítulo real.
- **Copas nacionales** (`/league/:id` de una copa): cuadro y goleadores reales en vez de la liga de demostración.
- **Portada**: cifras reales (clubes, jugadores, competiciones), competiciones activas enlazadas a su página
  (`competitionPath`) y temporada actual.
- Se vuelven a pedir `dateOfBirth` (jugadores y entrenadores) y `contractUntil`: el backend los cambió a
  `DateOnly` y ya no rompen las consultas.
- Traducciones de todos los textos nuevos en los 5 idiomas.

### Corregido

- **Lista de equipos rota en dev**: `teams` fallaba entero porque 16 equipos tienen `slug` nulo (campo `String!`).
  El cliente ya no pide `slug` (no se usaba) y pide `userId` y `fifaRanking`.
- **Tests intermitentes**: `asyncUtilTimeout` a 3 s (`vitest.setup.js`) y `testTimeout` a 15 s en el proyecto
  `unit`; con la suite en paralelo algunos tests superaban los límites por defecto.

### Configuración local

- Sin `.env`, `VITE_API_URL` cae a `http://localhost:3000/graphql` y todas las páginas muestran la demo. Para
  desarrollo hay que crear `.env.local` (ignorado por git) con `VITE_API_URL=http://fas-dev.site/graphql`
  mientras el HTTPS de dev esté caído (ver `.env.example`).

### Tests

- 139 archivos / 504 tests en verde (antes 125 / 435).

## 2026-09-28 — Integración completa con la API GraphQL

El cliente pasa a usar **todas** las operaciones que expone la API (158) y sus 165 documentos GraphQL validan
contra el schema real. Detalle técnico en [API_INTEGRATION.md](API_INTEGRATION.md).

### Añadido

- **Competiciones**: temporadas, competiciones y fases (API, hooks y paneles de admin); páginas de AFCON,
  CAF Champions League, CAF Confederation Cup, CHAN, eliminatorias mundialistas y `LeaguePage` conectadas a
  `standings`, `topScorers`, `topMinutesPlayers` y `cupBracket`; nueva ruta `/league/:competitionId`.
- **Generación de calendarios** en el admin: liga (todos contra todos), copa (a 1 o 2 partidos) e híbrida
  (grupos + eliminatoria).
- **Partidos**: jornadas y partidos (CRUD + carga de resultados), eventos, estadísticas por equipo y jugador;
  Match Center y ficha de partido con goleadores, estadísticas, alineaciones y terna arbitral; últimos partidos
  y medias de temporada en `ClubPage`.
- **Arbitraje**: designación y publicación de la terna, evaluaciones y medias; `RefereeDashboard` con perfil,
  designaciones y evaluaciones reales (vínculo cuenta ↔ ficha de árbitro).
- **Estadísticas**: `StatsHubPage` con selector de competición; estadísticas de temporada en `ComparePage` y
  `PlayerDashboard` (`playerSeasonStats`, no documentada pero disponible en la API).
- **Selecciones**: `NationalSquadPage` con el read model `nationalTeamSquad` (caps, valor, capitán,
  seleccionador, ranking FIFA, historial AFCON); nueva ruta `/national-squad/:teamId`.
- **Usuarios y roles**: asignar/quitar rol por email y catálogo de roles con permisos en el admin; aviso de
  email ya registrado en el registro.
- **Suscripciones**: planes y categorías contra la API (antes Redux), suscripciones por usuario con alta
  manual y reembolso, suscripción real en "Mi cuenta".
- **CountryPage**: divisiones reales del país (masculinas y femeninas) enlazadas a su liga.
- **Páginas de detalle**: `/coach-history/:id`, `/coach-scores/:id`, `/tactical-attributes/:id` y
  `/match-event/:id`, con enlaces desde el admin, la ficha de partido y `CoachPage`.
- Utilidades: `src/lib/dateTime.js`, `src/lib/entityLink.js`, `src/lib/myRefereeLink.js`,
  `RecordDetail`, `MatchPicker`, `src/test/graphqlMock.js`.
- Script `pnpm validate:graphql` (`scripts/validate-graphql.mjs`); `graphql` pasa a ser devDependency explícita.
- Traducciones de las nuevas secciones y acciones en los 5 idiomas.
- Informe para backend: `reports/FAS-peticiones-backend-2026-09-28.pdf`.

### Cambiado

- `CrudPanel`: `onDelete` opcional, props `toolbar` y `headerActions`; la columna de acciones se oculta si no
  hay acciones. Compatible con los paneles existentes.
- `myPlayerLink` reimplementado sobre `createEntityLink` (misma API pública).
- `playersApi` y `competitionsApi` usan el helper de fechas compartido.
- Menú del admin: la entrada `matchRecords` (sin sección) se sustituye por las secciones reales de partidos.

### Corregido

- **Editar desde el admin fallaba en 13 entidades**: las mutations `*Update` enviaban el `id` como argumento
  aparte y la API solo acepta `input` con el `id` dentro (equipos, destacados, jugadores, entrenadores y su
  historial/atributos/valoraciones, países, ciudades, estadios, confederaciones, federaciones, asociaciones).
- **CI y Docker rotos desde la migración a pnpm** (`5e83e4d`): `ci.yml` y el `Dockerfile` seguían usando
  `npm ci` / `cache: npm` sin `package-lock.json`. Ahora usan pnpm (`pnpm/action-setup`, `cache: pnpm`,
  `pnpm install --frozen-lockfile`, corepack en Docker) y la versión queda fijada en `packageManager` (`pnpm@10.34.5`).
- `fetchPermissions` usaba `permissions(role:)`, que la API rechaza; ahora usa `rolePermissions(roleCode)`.

### Tests

- 125 archivos / 435 tests en verde (antes 107 / 366). Tests nuevos para todas las capas de API añadidas,
  helpers de mapeo y cada página/panel en sus caminos mock y API.
