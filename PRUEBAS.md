# Pruebas antes de subir a git

Lista para comprobar a mano el trabajo pendiente de subir: los 8 commits del 24–25/11 y el trabajo del 03/12/2026.
Ordenada de lo automático a lo manual. Cada prueba dice dónde ir y qué se debe ver.

## 0. Preparación

1. Instalar las dependencias: `npx pnpm install`.
2. Comprobar que `.env.local` apunta a `https://api.fas-dev.site/graphql`.
3. Arrancar la web: `npx vite` y abrir la dirección que indique (normalmente `http://localhost:5173`).
4. Probar con la web en **español** y cambiar una vez a otro idioma (EN, FR, PT o AR).

## 1. Comprobaciones automáticas

| Comando | Debe dar |
|---|---|
| `npx vitest run --project unit` | Todos los tests en verde (811 el 03/12) |
| `npx eslint .` | 0 errores (1 aviso conocido de `PaymentForm`) |
| `npx vite build` | Build correcto |
| `GRAPHQL_URL=https://api.fas-dev.site/graphql node scripts/validate-graphql.mjs` | 223/224 (solo falla `refreshToken`, pendiente del backend) |

### Batería automática de las secciones 2 y 3 (Playwright)

`scripts/e2e/pruebas.mjs` hace 28 comprobaciones de las secciones 2 y 3 en Chrome. No usa sesión de administrador, no
crea cuentas y no paga. Necesita dos servidores en marcha:

```
npx vite --port 5179 --strictPort
VITE_API_DATA=off npx vite --port 5180 --strictPort
node scripts/e2e/pruebas.mjs
```

Resultado del 03/12/2026: **28/28 superadas**, sin errores de página. Quedan **solo a mano**:
- Admin → Noticias (crear, editar y borrar) y Admin → Multimedia: necesitan sesión real de administrador.
- Registro completo con un correo de pruebas: crea una cuenta real en la API de dev.
- Pago en sandbox: faltan las credenciales de Payit.

## 2. Los 8 commits del 24–25/11

### Noticias y vídeos con la API (`8a3c917`)
- [ ] `/news`: las noticias cargan; abrir una muestra el artículo.
- [ ] Admin → Noticias (requiere sesión real de administrador): crear, editar y borrar una noticia de prueba.
- [ ] Admin → Multimedia: un vídeo en "procesando" tiene el botón "↻ Comprobar estado".

### Cabecera de país y contenido compartido (`f34bdad`)
- [ ] `/country/cameroon` y `/country/nigeria`: la cabecera muestra cifras distintas en cada país (antes todos
      tenían las de Camerún).
- [ ] En un club, un partido y una liga: aparecen la galería de vídeos, las noticias relacionadas y la ☆.

### Rendimiento de partidos (`1b54893`)
- [ ] La ficha de un club o de un entrenador de la API carga rápido y solo muestra los partidos de su equipo.

### Datos de la API con el mismo diseño (`a2e2957`, `53f9c09`)
- [ ] `/country/nigeria`: aparecen las ligas de la API (NPFL y Nigeria FA Cup, con la etiqueta "Copa").
- [ ] Los clubes de la API (Kano Lions FC…) y sus jugadores se ven con el mismo diseño que los reales.
- [ ] Rutas antiguas: `/club?team=00000000-0000-4000-8000-a00000000003` lleva a `/country/nigeria/club/kano-lions-fc`.
- [ ] `/player`, `/club`, `/matches`, `/stats` y `/compare` tienen el diseño del menú principal.
- [ ] Con `VITE_API_DATA=off` en `.env.local` (reiniciando la web) solo se ven los datos públicos. Quitar esa línea
      al terminar.

### Documentación (`4c90da7`, `be7bd15`, `75a725f`)
- [ ] Leer `PENDIENTES.md`.

## 3. Trabajo del 03/12/2026

### Mapa
- [ ] Portada: Seychelles, Mauricio, Comoras, Cabo Verde y Santo Tomé tienen forma; al pasar el ratón por el punto
      aparecen, como en los demás países, su silueta ampliada con la bandera y la ficha (clubes, jugadores, divisiones).
- [ ] Pasar el ratón de Sudáfrica a **Lesoto**: se puede seleccionar y el clic abre su página. Lo mismo con Eswatini
      y Gambia.
- [ ] El norte de Somalia se puede pulsar. Los nombres del tooltip salen en el idioma de la web.

### Portada si falla el 3D (prioridad 1)
- [ ] `/?map=2d`: buscador y lista de los 54 países. Escribir "camerun" y pulsar: abre Camerún.
- [ ] La barra lateral sigue funcionando.

### FASCAST
- [ ] Botón FASCAST en el menú, también a 1280 px de ancho, sin desbordarse.
- [ ] `/fascast`: pestañas por temporada; elegir un episodio cambia la URL (`?ep=`); ▶ muestra "disponible
      próximamente"; los temas enlazan a noticias.

### Coherencia de perfiles (prioridad 2)
- [ ] Menú 🔍 → "Solomon Agbasi": 1 resultado, con la misma ficha a la que se llega desde Hearts of Oak.
- [ ] Buscar "cote" (sale el país), "Young Africans" (sale el club de cada país) y "Hearts of Oak" (sale el club).
- [ ] En la ficha de Agbasi, ⚖️ abre la comparación con él ya elegido.

### Selecciones que se conservan (prioridad 3)
- [ ] `/player`: filtrar por Porteros, pulsar "Ver más", abrir un jugador y pulsar «Atrás»: vuelve la misma lista y
      en la misma posición.
- [ ] Liga de Ghana → Clasificación → 2025–26. Recargar: sigue en 2025–26.
- [ ] `/market-value` → Femenino: el subtítulo dice "Solo femenino", los títulos dicen "· Femenino" y la pestaña se
      mantiene al cambiar de vista.

### Mensajes claros (prioridad 4)
- [ ] Abrir una ficha que no existe (`/country/ghana/club/hearts-of-oak/player/solomon-agbasy`): "Jugador no
      encontrado", Buscar «solomon agbasy», Volver e Inicio.
- [ ] Herramientas del navegador → Red → **Sin conexión** y abrir `/news`: sale el aviso amarillo "El servidor de FAS
      no responde". Al volver a conectar, desaparece.

### Suscripción y pago (sin pagar ni crear cuentas)
- [ ] `/membership` → Scout: lleva a `/checkout?plan=SCOUTS`. Elegir Mensual y **recargar**: sigue "Scouts · Pagar €15".
- [ ] `/register?plan=SCOUTS`: Scout preseleccionado y 10 tipos de cuenta.
- [ ] Opcional, con un correo de pruebas: registrarse y confirmar. Tras iniciar sesión debe llevar al pago de Scout,
      **no** al panel de administración.

### Demo del ojeador
1. [ ] `/player`: Selección = Ghana, Posición = Porteros; abrir el primero.
2. [ ] Pulsar ☆ y luego ⚖️. En "Jugador 2", buscar un portero nigeriano (p. ej. Maduka Okoye).
3. [ ] Abrir su ficha y pulsar ☆. En `/favorites` aparecen los dos.
4. [ ] En la comparación, pulsar **Compartir** (copia el enlace). Abrirlo en el móvil (o en modo móvil del navegador):
      se ven los mismos dos jugadores.

## 4. Antes de subir

- [ ] `git status` y `git diff --stat`: revisar los archivos cambiados.
- [ ] Si algo falla, anotar qué prueba y qué se vio, y corregirlo antes de hacer los commits.
