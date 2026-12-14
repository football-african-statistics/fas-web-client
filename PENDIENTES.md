# Pendientes del proyecto

Estado a **3 de diciembre de 2026**. El detalle de lo hecho está en [CHANGELOG.md](CHANGELOG.md) y el de la API
en [API_INTEGRATION.md](API_INTEGRATION.md). 🆕 = surgido el 03/12/2026.

## Estado actual

- **Rama:** `feature/api-full-integration`, al día con `origin/release/development` y `master` (sin cambios en el
  remoto desde el 23/11). La rama remota se borró: el push la vuelve a crear.
- **Sin subir:** 8 commits del 24–25/11 (`8a3c917` … `75a725f`) y todo el trabajo del 03/12 sin commit.
- **Calidad:** 811 tests unitarios en verde (`pnpm test`), lint sin errores (1 aviso conocido), build correcto y
  223/224 documentos GraphQL válidos (falta `refreshToken` en la API; comprobado el 03/12).
- **Datos de la API:** se combinan con los estáticos en todas las páginas del menú principal, con el mismo diseño
  (`VITE_API_DATA=off` para mostrar solo estáticos). La API de dev tiene solo datos de prueba: para enseñar la web a
  clientes, usar el interruptor apagado.
- **Datos:** reales donde hay fuente (API FAS, Wikipedia / Wikidata, ESPN, lista FIFA). Lo demás son datos generados
  deterministas y sin etiqueta en la interfaz (ver la sección "Datos generados" de cada entrada del CHANGELOG).

## 1. Guardar el trabajo (lo más urgente)

- [ ] Push de los 8 commits del 24–25/11.
- [ ] 🆕 Commits del trabajo del 03/12 (uno por tema): mapa (islas, enclaves, Somalia, nombres traducidos), FASCAST,
      portada sin 3D, coherencia de perfiles (búsqueda, clubes por país, comparar), selecciones en la URL, mensajes de
      error y datos que faltan, flujo de suscripción y botón Compartir.
- [ ] Abrir el PR (probablemente a `release/development`). Para hacerlo desde aquí: `gh auth login`.

## 2. Pendiente de recibir o de hacer por el responsable del proyecto

- [ ] 🆕 **Documento de trabajo** (26 áreas, 17 hallazgos con pasos de reproducción): no llegó; solo las 4
      prioridades (hechas). Con él se revisan los demás hallazgos.
- [ ] 🆕 **Pasos para reproducir** "dos clubes nigerianos muestran los datos de un club camerunés": no se ha podido
      reproducir (revisadas las 36 fichas de clubes de Nigeria, rutas antiguas, liga femenina, búsqueda y comparar).
- [ ] 🆕 **Mensaje a Yotis** con el orden de tareas, el responsable de cada prioridad y lo que se verá en la próxima
      demo (borrador preparado; faltan los nombres de los responsables) y **programar la llamada**.

## 3. Pedir al backend

### Para la próxima demo
- [ ] 🆕 **Registro y suscripción.** La web ya envía `role: "PUBLIC"` (obligatorio en `SignUpInput`; antes no se
      enviaba y el registro fallaba siempre) y un `userType` válido por perfil (Club → CLUB_ADMIN, Entrenador →
      COACH, Árbitro → REFEREE; Scout, Agente, Academia, Jugador, Medios, Apuestas y Aficionado → PUBLIC). Confirmar:
      ¿es correcto ese mapeo?, ¿el pago sube el rol a PREMIUM?, ¿cómo recibe la contraseña quien paga sin
      registrarse?, ¿el token nuevo lleva el rol actualizado (sin `refreshToken` hay que volver a iniciar sesión)?
- [ ] 🆕 **Pagos en sandbox:** credenciales y tarjetas de prueba de Payit.
- [ ] 🆕 **Roles editoriales (FP-69):** la API ya incluye ADMIN, OPERATOR, EDITOR_COUNTRY y EDITOR_LEAGUE,
      con ámbitos explícitos en `user_scopes` y auditoría central. Para la demo de "un editor corrige el resultado
      y el goleador" falta asignar el rol/ámbito de competición y validar el flujo extremo a extremo; la web ya
      reconoce estos roles y expone accesos editoriales/auditoría para administración.
- [ ] 🆕 **Traspasos:** no hay entidad de traspaso (solo `playerUpdate.teamId`, sin fecha ni origen/destino) ni
      consulta de alineaciones por jugador. Sin ellas, tras un traspaso la ficha solo muestra los partidos del club
      nuevo.
- [ ] `matchEvents(matchId:)`, `stages(competitionId:)` y `fixtures(stageId:)` responden `BAD_REQUEST` siempre
      (afecta a la demo de corregir el goleador).

### Datos
- [ ] 🆕 **Clubes enviados que no están en la API** (comprobado el 03/12): solo tiene los datos de prueba del 06/11
      (11 equipos: 8 clubes nigerianos de prueba + 3 selecciones; 3 competiciones; 0 entrenadores). Cargarlos con su
      competición (liga y división) y su país: la web descubre los clubes de la API a través de
      `competitions(countryCode)` → clasificaciones y partidos.
- [ ] 🆕 `federations { countryCode }` falla ("Cannot return null for non-nullable field
      FederationType.countryCode"): las 54 federaciones tienen el país vacío.
- [ ] `continentMap` devuelve cada país dos veces y contadores de relleno (100/200/5).
- [ ] Partidos sin `stadiumId` y `fifaRanking` del seed no reales.

### Técnico
- [ ] Publicar `refreshToken` / `RefreshTokenInput` (las sesiones caducan antes de tiempo). No tocar el código de
      renovación del cliente; comprobar con `GRAPHQL_URL=https://api.fas-dev.site/graphql node scripts/validate-graphql.mjs`.
- [ ] Los errores incluyen el `stacktrace` del servidor.
- [ ] Suscripciones `mediaStatusUpdate` / `ingestionDocumentProgress`: no están en el schema (¿endpoint WebSocket?).
- [ ] 🆕 **Audio para FASCAST:** `MediaAssetKind` solo admite IMAGE, VIDEO, DOCUMENT y OTHER. Con audio, rellenar
      `audioUrl` en `src/features/fascast/data/episodes.js` y la página lo reproduce.
- [ ] 🆕 **IP del pago:** hoy la web la pide a un servicio externo (`api.ipify.org`) porque `subscriptionCheckout` la
      exige; mejor que la obtenga el propio backend.

## 4. Trabajo de frontend pendiente

- [ ] 🆕 Ficha de jugador con el historial completo tras un traspaso (cuando backend publique los traspasos).
- [ ] 🆕 Ensayar la demo del editor (panel de partidos y eventos) cuando exista el rol.
- [ ] Probar los entrenadores de la API con datos reales (la API de dev tiene 0; solo cubierto por tests).
- [ ] Páginas antiguas que quedan como respaldo (entidad no encontrada o `VITE_API_DATA=off`): `ClubPage`
      (`/club?team=`), `PlayerPage`, `LeaguePage`, `MatchDetailPage`, `CoachPage`, `NationalSquadPage`. Borrarlas
      cuando la API tenga datos reales.
- [ ] Actualizar los resultados de la liga de Sudáfrica (`pnpm data:matches`): Kaizer Chiefs – Stellenbosch (13/10)
      ya se jugó y tiene vídeo, pero figura como no jugado.
- [ ] Revisar en móvil: Highlights, Partidos del entrenador y la caja Perfil del jugador de selección (solo se
      comprobaron en escritorio).
- [ ] Revisar los datos generados que aparecen junto a personas reales antes de enseñar la web en público: valor de
      mercado, agente, contrato, peso, email, móvil y clips de Highlights.
- [ ] 🆕 Portugués: falta el bloque de textos del pago (`checkout`); hoy sale en inglés.

## 5. Decisiones de producto abiertas

| Tema | Pregunta |
|---|---|
| Liga en las dos fuentes | La NPFL sale dos veces (Wikipedia, 20 clubes reales; API, 8 de prueba). ¿Se fusionan cuando la API tenga datos reales? |
| Reorganizar la navegación (aplazado el 20/10) | 🆕 Ya son 9 botones con FASCAST (caben de 1280 a 1920 px con el buscador compacto hasta 1700 px). Propuesta **A** (recomendada): se reagrupan los menús; "Jugadores" pasa a "Personas". Propuesta **B**: menos botones (Mercado ▾ con Traspasos/Valor y Medios ▾ con Noticias/FAS TV/FASCAST). ¿A o B? ¿Nombre "Personas", "Jugadores y staff" o "Protagonistas"? ¿Fútbol femenino como grupo dentro de Competiciones o como botón propio? |
| Estrategia de datos | Signal (FIFA Connect) cubre 6 de 54 países. ¿Pedimos a las federaciones sus datos de FIFA Connect o ampliamos el scraping de fuentes públicas? |
| Vídeos de YouTube | ¿Conseguimos una clave gratuita de la YouTube Data API para cargar vídeos antiguos? Sin ella el RSS solo da los últimos 15 por canal y hay que ejecutar `pnpm data:videos` a menudo. |
| Champions femenina CAF | Faltan las fases previas por zonas (UNAF, WAFU, COSAFA…). Están en Wikipedia: ¿se añaden? |
| Árbitro FIFA → Partidos | Sus partidos no tienen ficha: los de liga son generados y los de CAF no tienen página de partido. ¿Creamos una ficha de partido internacional para poder poner el 🎬 y los filtros? |
| Tema claro | ¿Los textos secundarios pasan también al color del texto principal? Hoy solo cambió el tema oscuro. |
| Título del club | ¿"Estadísticas del equipo" en español o literal "Team stats"? |
| Jugador → Contrato y valor | "Contrato hasta" se repite con la fila Contrato de la caja Perfil. ¿Se quita de una? |
| Partidos completos → Más filtros | Hoy: minutos, aportación y nota. ¿Son los filtros que se querían? |
| Icono 🎬 | ¿En cada fila (actual) o dentro del panel desplegado? |
| `/international` | ¿Se quita la etiqueta "SELECCIONES" / "CLUBES" bajo las pestañas, que repite la pestaña? |

## 6. Depende del backend o de fuentes externas (sin acción inmediata)

- **Vídeos de partidos:** todos los 🎬 llevan a "aún no disponible". Cuando la API tenga vídeos, pasar su URL a
  `MatchVideo` (`src/features/country/pages/CountryMatchPage.jsx`, prop `src`) y generar los clips de Highlights a
  partir de ellos (`playerHighlights.js`).
- **Huecos de datos:**
  - 16 países sin clasificación de liga.
  - Unos 450 clubes sin entrenador ni plantilla real.
  - Academias de la mayoría de países.
  - ESPN solo tiene la temporada 2026–27 con detalle en Sudáfrica (`rsa.1`).
  - Wikidata casi no tiene estado civil, hijos ni segunda nacionalidad.
- **Sin fuente reutilizable** (siguen generados): valores de mercado (Transfermarkt prohíbe reutilizar), agentes
  (registro FIFA con cuenta), asistencias, mapas de calor e importes de traspasos.

## 7. Menores

- [ ] Excluir `coverage/` del lint (2 avisos).
- [ ] `src/features/checkout/components/PaymentForm.jsx`: aviso de React Compiler (usa una librería incompatible).
- [ ] Tests de Storybook (`pnpm test:storybook`): falta instalar los navegadores de Playwright.
