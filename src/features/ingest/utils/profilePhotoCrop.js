/**
 * Utilidades de recorte de la foto de perfil (PLAYER_CV).
 * Separadas del componente para cumplir con react-refresh/only-export-components.
 */

/** Carga una imagen en un <img> fuera del DOM antes de dibujarla en canvas. */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    /* Los object URL (blob:) y los data URL son same-origin y no necesitan
       CORS; poner crossOrigin en ellos puede hacer que fall(en) en algunos
       navegadores. Solo lo exigimos para URLs http(s) de S3. */
    if (/^https?:/i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar la imagen para recortar"));
    image.src = src;
  });
}

/** Dibuja el área recortada en un cuadrado de `size×size` y devuelve un data URL JPEG. */
export async function getCroppedDataUrl(imageSrc, pixelCrop, size = 512) {
  if (!pixelCrop?.width || !pixelCrop?.height) {
    throw new Error("Área de recorte inválida");
  }
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    size,
    size,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}
