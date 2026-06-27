# FAS — Dashboards por rol + Control de acceso (RBAC)

Sistema de paneles administrativos por perfil con control de acceso basado en roles,
autenticación **mock local** (sin backend todavía) y una **ruta oculta** para el
admin de plataforma.

- **Stack:** React 19 · React Router 7 · Redux Toolkit · react-hook-form · Tailwind + design-system portado.
- **Arquitectura:** Feature-Based + Atomic Design. Cada componente es pequeño y tiene su `.stories.jsx` (Storybook) y su `.test.jsx` (Vitest).
- **Sin dependencias nuevas** y **sin tocar el mapa 3D**.

---

## 1. Credenciales de acceso

> Contraseña para **todas** las cuentas demo: **`fas`**

| Perfil | Email | Rol interno | Panel |
|---|---|---|---|
| Jugador | `player@fas.africa` | `player` | `/dashboard/player` |
| Coach | `coach@fas.africa` | `coach` | `/dashboard/coach` |
| Árbitro | `referee@fas.africa` | `referee` | `/dashboard/referee` |
| Club | `club@fas.africa` | `club` | `/dashboard/club` |
| Academia | `academy@fas.africa` | `academy` | `/dashboard/academy` |
| Agente | `agent@fas.africa` | `agent` | `/dashboard/agent` |
| **Admin de plataforma** 🛡 | `admin@fas.africa` | `platform_admin` | **`/internal/control`** (oculta) |

La sesión se guarda en `localStorage` (`fas.auth.user`) y sobrevive a recargas.

> Definidas en `src/features/auth/config/mockUsers.js`. Para conectar el backend real,
> solo se reemplaza la función `authenticate()`; el resto de la app no cambia.

---

## 2. Rutas

| Ruta | Acceso | Descripción |
|---|---|---|
| `/login` | Pública | Login con atajos demo (el admin **no** aparece como atajo). |
| `/dashboard` | Autenticado | Redirige al panel del rol actual. |
| `/dashboard/{player,coach,referee,club,academy,agent}` | Solo ese rol | Panel del perfil. Otro rol → redirige a su propio panel. |
| `/internal/control` | Solo `platform_admin` | **Ruta oculta**, sin enlace en ningún menú. Cualquier otro visitante (o sin sesión) es redirigido a `/` de forma silenciosa. |

Acceso al login desde el sitio: botón **"Log In"** del nav. Con sesión activa, el nav
muestra **"My Dashboard"** apuntando al panel del rol.

---

## 3. Matriz de permisos (RBAC)

Fuente única de verdad: `src/features/auth/config/roles.js`.
El `platform_admin` tiene el comodín `*` → pasa **todos** los chequeos.

| Permiso | Player | Coach | Referee | Club | Academy | Agent | Admin |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| `profile:view` / `profile:edit` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `media:manage` | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| `documents:manage` | ✓ | ✓ | ✓ | — | — | — | ✓ |
| `billing:manage` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `stats:edit` | ✓ | ✓ | — | ✓ | ✓ | — | ✓ |
| `matches:view` | ✓ | ✓ | ✓ | ✓ | — | — | ✓ |
| `squad:manage` | — | ✓ | — | ✓ | ✓ | — | ✓ |
| `roster:manage` | — | — | — | ✓ | ✓ | — | ✓ |
| `availability:manage` | — | — | ✓ | — | — | — | ✓ |
| `transfers:manage` | — | — | — | ✓ | — | ✓ | ✓ |
| `clients:manage` | — | — | — | — | — | ✓ | ✓ |
| `offers:manage` | — | — | — | — | — | ✓ | ✓ |
| `analytics:view` | — | — | — | ✓ | ✓ | ✓ | ✓ |
| `users:manage` | — | — | — | — | — | — | ✓ |
| `roles:assign` | — | — | — | — | — | — | ✓ |
| `content:moderate` | — | — | — | — | — | — | ✓ |
| `platform:configure` | — | — | — | — | — | — | ✓ |
| `audit:view` | — | — | — | — | — | — | ✓ |

El control se aplica en **dos capas**: guardas de ruta (`RequireRole`) y gates de UI
(`<Can>` / `<DashAction permission="...">`). Si un rol no tiene el permiso, el botón
ni siquiera se renderiza.

---

## 4. Acciones por panel

### 🛡 Admin de plataforma — `/internal/control`
- **Control Center:** métricas globales (cuentas, roles activos, pendientes, incidencias).
- **User Management:** tabla de usuarios + `Crear usuario`, `Cambiar rol`, `Suspender`.
- **Roles & Access:** conteo por rol + `Editar permisos`.
- **Content Moderation:** perfiles marcados / media reportada + `Revisar cola`.
- **Platform Config:** registros, modo mantenimiento + `Abrir ajustes`.
- **Audit Log:** registro de actividad + `Exportar`.

### ⚽ Jugador — `/dashboard/player`
Overview (KPIs) · `Editar perfil` · `Actualizar stats` · Match Log · `Subir media` · `Subir documento` · `Gestionar plan`.

### 🧑‍💼 Coach — `/dashboard/coach`
Overview · `Editar perfil` · `Añadir jugador` (plantilla) · Match Log · `Registrar entreno` · `Subir licencia` · `Gestionar plan`.

### 🟨 Árbitro — `/dashboard/referee`
Overview · `Editar perfil` · `Definir disponibilidad` · Designaciones · `Subir certificado` · `Gestionar plan`.

### 🏟 Club — `/dashboard/club`
Overview · `Editar club` · `Registrar jugador` · `Gestionar staff` · `Nuevo traspaso` · `Abrir reportes` · `Gestionar plan`.

### 🎓 Academia — `/dashboard/academy`
Overview · `Editar academia` · `Añadir prospecto` · `Gestionar grupos` · `Ver progreso` · `Gestionar plan`.

### 🤝 Agente — `/dashboard/agent`
Overview · `Editar perfil` · `Añadir cliente` · `Nueva oferta` · `Seguir trato` · `Abrir mercado` · `Gestionar plan`.

---

## 5. Cómo probarlo manualmente

1. **Levantar la app**
   ```bash
   npm run dev
   ```
   Abrir la URL que imprime Vite (normalmente `http://localhost:5173`).

2. **Login por rol**
   - Ir a `/login` (o clic en **Log In** del nav).
   - Usar un atajo demo o escribir email + `fas`.
   - Verifica que te lleva al panel correcto y que solo aparecen las secciones/acciones de ese rol.

3. **Aislamiento entre roles** (lo importante del RBAC)
   - Logueado como **player**, escribe a mano `/dashboard/club` → debe redirigir a `/dashboard/player`.
   - Confirma que un player NO ve botones como *New transfer* o secciones *Roster/Transfers*.

4. **Ruta oculta de admin**
   - Sin sesión (o como cualquier rol no-admin), entra a `/internal/control` → te manda a `/` (o a `/login` si no hay sesión). No hay ningún enlace que la revele.
   - Cierra sesión, ve a `/login`, entra con `admin@fas.africa` / `fas`. Serás llevado a `/internal/control` con todos los privilegios.

5. **Persistencia**
   - Tras loguear, recarga la página: la sesión se mantiene (localStorage).
   - **Log out** (botón en la barra superior del panel) limpia la sesión y vuelve a `/login`.

---

## 6. Cómo probarlo automáticamente

```bash
# Tests unitarios (Vitest + Testing Library)
npm run test

# Tests con cobertura
npm run test:coverage

# Storybook (explorar cada componente aislado)
npm run storybook        # http://localhost:6006

# Tests de stories (en navegador, requiere Playwright)
npm run test:storybook

# Lint y build de producción
npm run lint
npm run build
```

**Estado actual:** `npm run test` → **223 tests / 80 archivos en verde**.

Qué cubren los tests:
- **Config/lógica:** `roles` (matriz de permisos, wildcard admin, denegaciones), `mockUsers` (auth, normalización de email), `dashboardNav`, `authSlice` (login/logout/error/persistencia).
- **Hooks:** `useAuth` (login válido/ inválido, logout), `usePermissions` (any/all, denegado sin sesión).
- **Guardas:** `ProtectedRoute`, `RequireRole` (rol correcto, rol incorrecto silencioso, sin sesión).
- **Componentes:** `Can`, `DashAction`, `DashInfoRow`, `DashStats`, `DashSection`, `RoleTag`, `DashAvatar`, `DashNavLink`, `DashboardSidebar/Topbar/Layout`, `AdminUserRow`, `LoginForm`, `DemoAccountChip`.
- **Páginas:** cada panel de rol verifica su título y que aparecen **solo** sus acciones permitidas; `LoginPage` y `AdminDashboard`.

---

## 7. Mapa de archivos

```
src/
├─ app/
│  ├─ slices/authSlice.js            # estado de sesión + persistencia localStorage
│  └─ store/makeStore.js             # fábrica de store (app + tests + stories)
├─ features/
│  ├─ auth/
│  │  ├─ config/roles.js             # ROLES, PERMISSIONS, matriz, helpers
│  │  ├─ config/mockUsers.js         # directorio demo + authenticate()
│  │  ├─ config/authState.js         # helper de estado para tests/stories
│  │  ├─ hooks/useAuth.js            # sesión + login/logout
│  │  ├─ hooks/usePermissions.js     # can(permiso)
│  │  ├─ components/ProtectedRoute, RequireRole, Can, LoginForm, DemoAccountChip
│  │  ├─ pages/LoginPage.jsx
│  │  └─ stories/withRole.jsx        # decorator de Storybook por rol
│  ├─ dashboard/
│  │  ├─ config/dashboardNav.js      # secciones del sidebar por rol
│  │  ├─ components/                 # DashboardLayout, Sidebar, Topbar, DashSection,
│  │  │                              # DashStats, DashAction, DashInfoRow, DashAvatar,
│  │  │                              # RoleTag, DashNavLink
│  │  └─ pages/                      # {Player,Coach,Referee,Club,Academy,Agent}Dashboard
│  │                                 # + DashboardIndex
│  └─ admin/
│     ├─ components/AdminUserRow.jsx
│     └─ pages/AdminDashboard.jsx    # panel oculto
└─ styles/dashboard.css              # estilos del shell (usa los tokens del design-system)
```
