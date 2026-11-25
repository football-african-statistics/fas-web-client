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

/**
 * Dibuja el área recortada respetando su proporción y devuelve un data URL JPEG.
 * Las fotos de los CV suelen ser retratos alargados: forzar un cuadrado recortaba
 * solo la cabeza, así que el lienzo usa la misma relación ancho/alto que el área
 * seleccionada. El ancho final se fija en `width` y el alto se calcula.
 */
export async function getCroppedDataUrl(imageSrc, pixelCrop, width = 768) {
  if (!pixelCrop?.width || !pixelCrop?.height) {
    throw new Error("Área de recorte inválida");
  }
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const scale = width / pixelCrop.width;
  canvas.width = width;
  canvas.height = Math.round(pixelCrop.height * scale);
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
    canvas.width,
    canvas.height,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}
