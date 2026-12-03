/**
 * ¿Puede el navegador dibujar el globo 3D? Hace falta WebGL: sin él (aceleración
 * por hardware desactivada, GPU bloqueada, navegadores antiguos o modos de
 * privacidad estrictos) three.js lanza un error al crear el renderizador.
 *
 * `?map=2d` en la URL fuerza el selector de países sin 3D (para probarlo).
 */
export function hasWebGL() {
  try {
    if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
    if (new URLSearchParams(window.location.search).get("map") === "2d") return false;
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}
