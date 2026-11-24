# FP-481 — UI de revisión de arbitraje (Frontend)

> Resumen del trabajo · **14 de noviembre de 2026**
> Repo: `fas-web-client` · Rama: `feature/FP-481-referee-ocr-review-ui`

## Objetivo
Cerrar el **frontend de FP-481**: UI de revisión OCR para **REFEREE_APPOINTMENT** (designaciones),
**REFEREE_LIST** (padrón) y **REFEREE_EVALUATION** (evaluaciones).

---

## 1. Implementación FP-481 (`fd2cd4d`)

**`ReviewPanel.jsx`** (núcleo del trabajo):
- Soporte para los **3 tipos** de documento: `REFEREE_APPOINTMENT`, `REFEREE_LIST`, `REFEREE_EVALUATION`,
  cada uno con su componente de revisión.
- **REFEREE_LIST**: ingiere **todas las secciones** (árbitros, asistentes, instructores, comité, staff CAF, fisios…).
- **Rol free-form**: nuevo tipo de columna `datalist` en `EditableTable` (texto libre + sugerencias del OCR).
  Aplicado a REFEREE_LIST y a los *officials* de APPOINTMENT y EVALUATION. Nunca enum cerrado; no se pierden valores.
- Resolvers de referencias (`DOCUMENT_REQUIREMENTS`, `EntitySearch`, `DynamicForm`), memos/handlers,
  `buildResolvedReferences`, `handleApprove`, `renderTypeReview`.
- **Approve no bloqueante**: `teamMap` de APPOINTMENT y `refereeMap` de EVALUATION se muestran como badges ámbar
  ("N pending") pero no impiden aprobar.
- `notes` como textarea por oficial; `matchId`/`evaluatorId` como inputs UUID manuales.

**`DocumentUpload.jsx`**: añadidos los 3 tipos (lista ordenada alfabéticamente).

**Fix de borrado de documentos**:
- `useIngest.js`: `useDeleteDocument` invalida la lista y hace `removeQueries(["ingest","document",id])`.
- `IngestPage.jsx`: `handleDeleted` cierra el panel si era el documento borrado.
- `DocumentList.jsx`: notifica `onDeleted`, muestra errores del delete y resetea el mutation.

*(5 archivos, +740/−60)*

## 2. Creación de equipos en designaciones (`e28ddb5`)
- `AppointmentTeamResolver` pasa de **reuse-only** a **reuse + create** con federación (`TeamCreateForm`),
  igual que `MATCH_SHEET`.
- `buildResolvedReferences` materializa equipos nuevos con `createTeam`; un equipo creado **con federación**
  cuenta como resuelto.
- **Árbitros** se mantienen **reuse-only** (el backend resuelve por nombre; `refereeCreate` exige
  DOB/badgeType/city/nationality que la designación no trae).

*(+36/−11)*

## 3. Validación del tipo de documento (`0ca748b`)
- El select arranca **sin tipo**, con placeholder *"Please select a type…"*.
- Si se intenta subir sin tipo → error *"Please select a document type."* (se limpia al elegir).
- El botón sigue deshabilitado durante subido/procesado.

## 4. Estilo de botones deshabilitados (`6718a4d`)
- `.dash-btn` no tenía estilo `:disabled` (se veían activos y con hover). Se añade `opacity: .5` +
  `cursor: not-allowed` y se limita el hover/lift a `:not(:disabled)`.
- Corrige el botón **Cancel** del modal **Delete Document** (que ya se deshabilitaba funcionalmente al borrar,
  pero no se notaba).

---

## Diagnósticos realizados
- **`"Error while fetching subquery from service teams"`**: era un fallo **transitorio**
  (`AggregateError [ETIMEDOUT]` del `teams-service` contra el RDS remoto). Se recuperó solo; verificado por
  subgraph (3002) y gateway (3010).
- **Datos en BD**: equipos = **11** (seed nigeriano + selecciones); árbitros = **79** (de REFEREE_LIST Elite A).
  Los clubes/árbitros de las designaciones **no existen**.
- **Cómo se crean los equipos hoy**: único camino real = admin `TeamsAdmin`
  (`/internal/control/football/teams`, permiso `platform:configure`, requiere SUPER_ADMIN). `SQUAD_LIST` **no**
  crea equipos; `ClubsAdmin` (`structure > clubs`) es un **mock legacy**; ningún flujo de ingesta crea equipos.

## Decisiones acordadas
- FP-481 **solo-frontend**; backend/prompt en follow-up aparte.
- `REFEREE_MATCH_REPORT-1` = **MATCH_SHEET**; las evaluaciones son `REFEREE_ASSESSOR_MATCH_REPORT-*`.
- Creación de equipos **inline** en APPOINTMENT como **fallback**; catálogo real vía admin.

## Verificaciones
- `eslint` limpio · `npm run build` OK · `vitest` **727 passed**
  (2 fallos **preexistentes** en `DashboardSidebar.test.jsx`, confirmados en `HEAD`).

## Jira (proyecto FP / FAS_PLATFORM)
- **FP-5** (Épica Ingesta OCR): `In Progress`
- **FP-475** (Story): `Done` — subtasks FP-476…FP-480 `Done`
- **FP-481**: `To Do` → **`In Progress`**
- **Follow-up** (prompt + persistir `role`/`gender`): **no existe** (por decisión, no se recreó)

## Estado del repo
Rama `feature/FP-481-referee-ocr-review-ui`, **4 commits** por delante de `release/development`,
**working tree limpio**, **sin push/PR**:

```
6718a4d style(ui): estado deshabilitado visible en botones .dash-btn
0ca748b feat(ingest): exigir tipo de documento antes de subir
e28ddb5 feat(ingest): crear equipos en designaciones de árbitros (FP-481)
fd2cd4d feat(ingest): UI de revisión de arbitraje (FP-481) y fix de borrado
```

`7 archivos, +787/−67`: `ReviewPanel.jsx`, `DocumentUpload.jsx`, `DocumentList.jsx`, `useIngest.js`,
`IngestPage.jsx`, `dashboard.css`, `animations.css`.

## Pendientes
1. **Push + PR** de la rama (y entonces mover FP-481 a `In Review`).
2. Prueba manual de **REFEREE_EVALUATION** (`REFEREE_ASSESSOR_MATCH_REPORT-123/-134`).
3. Recrear el **follow-up** (prompt rol free-form + persistir `role`/`gender`) si se quiere trazabilidad.
