/**
 * Acceso al dominio de media del backend (data-ingestion-service, federado en el
 * gateway). Flujo de subida en 3 pasos:
 *   1. requestUpload  → pide una URL presigned de S3 (mutación protegida).
 *   2. PUT del archivo → el navegador sube directo a S3 (no pasa por el backend).
 *   3. createAsset    → persiste el asset asociado a su entidad dueña.
 *
 * Las mutaciones requieren idToken con rol admin (auth: true).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Documentos ─────────────── */

const ASSET_FIELDS = `
  id
  ownerType
  ownerId
  kind
  status
  avStatus
  transcodeStatus
  caption
  durationSeconds
  originalFilename
  contentType
  url
  uploadedBy
  createdAt
`;

const REQUEST_UPLOAD = `
  mutation MediaAssetRequestUpload($input: RequestMediaUploadInput!) {
    mediaAssetRequestUpload(input: $input) {
      uploadUrl
      key
      expiresIn
    }
  }
`;

const CREATE_ASSET = `
  mutation MediaAssetCreate($input: CreateMediaAssetInput!) {
    mediaAssetCreate(input: $input) { ${ASSET_FIELDS} }
  }
`;

const DELETE_ASSET = `
  mutation MediaAssetDelete($id: ID!) {
    mediaAssetDelete(id: $id)
  }
`;

const MEDIA_ASSETS = `
  query MediaAssets($ownerType: MediaOwnerType, $ownerId: String, $status: MediaAssetStatus, $page: Int, $limit: Int) {
    mediaAssets(ownerType: $ownerType, ownerId: $ownerId, status: $status, page: $page, limit: $limit) {
      items { ${ASSET_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const START_TRANSCODE = `
  mutation MediaAssetStartTranscode($id: ID!) {
    mediaAssetStartTranscode(id: $id) { ${ASSET_FIELDS} }
  }
`;

const SYNC_TRANSCODE = `
  mutation MediaAssetSyncTranscode($id: ID!) {
    mediaAssetSyncTranscode(id: $id) { ${ASSET_FIELDS} }
  }
`;

const HLS_PACKAGE = `
  mutation MediaAssetHlsPackage($id: ID!) {
    mediaAssetHlsPackage(id: $id) {
      master
      renditions { content }
      expiresIn
    }
  }
`;

/* ─────────────── Requests ─────────────── */

/**
 * Paso 1: solicita la URL presigned. Devuelve { uploadUrl, key, expiresIn }.
 * @param {{ownerType:string, ownerId:string, filename:string, contentType:string}} input
 */
export async function requestUpload(input) {
  const data = await graphqlRequest(REQUEST_UPLOAD, { input }, { auth: true });
  return data.mediaAssetRequestUpload;
}

/**
 * Paso 2: sube el archivo directo a S3 mediante un PUT a la presigned URL.
 * Usa XHR para poder reportar progreso (fetch no expone upload progress).
 * @param {string} uploadUrl
 * @param {File} file
 * @param {(pct:number)=>void} [onProgress] 0..100
 */
export function putToS3(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`S3 upload failed: HTTP ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Network error uploading to S3"));
    xhr.send(file);
  });
}

/**
 * Paso 3: persiste el asset con la key devuelta por requestUpload.
 * @param {object} input CreateMediaAssetInput
 */
export async function createAsset(input) {
  const data = await graphqlRequest(CREATE_ASSET, { input }, { auth: true });
  return data.mediaAssetCreate;
}

/**
 * Flujo completo de subida (pasos 1-3) para un archivo.
 * @param {{ownerType:string, ownerId:string, file:File, caption?:string}} params
 * @param {(pct:number)=>void} [onProgress]
 */
export async function uploadMedia({ ownerType, ownerId, file, caption }, onProgress) {
  const { uploadUrl, key } = await requestUpload({
    ownerType,
    ownerId,
    filename: file.name,
    contentType: file.type || "application/octet-stream",
  });
  await putToS3(uploadUrl, file, onProgress);
  return createAsset({
    ownerType,
    ownerId,
    s3Key: key,
    originalFilename: file.name,
    contentType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    caption: caption || undefined,
  });
}

/** Lista paginada de assets, filtrable por owner y estado. Devuelve { items, meta }. */
export async function fetchMediaAssets({ ownerType, ownerId, status, page = 1, limit = 50, signal } = {}) {
  const data = await graphqlRequest(
    MEDIA_ASSETS,
    { ownerType, ownerId, status, page, limit },
    { signal },
  );
  return data.mediaAssets;
}

/** Elimina un asset (S3 + BD). Devuelve Boolean. */
export async function deleteAsset(id) {
  const data = await graphqlRequest(DELETE_ASSET, { id }, { auth: true });
  return data.mediaAssetDelete;
}

/** Inicia la transcodificación a HLS de un video. */
export async function startTranscode(id) {
  const data = await graphqlRequest(START_TRANSCODE, { id }, { auth: true });
  return data.mediaAssetStartTranscode;
}

/**
 * Pregunta a AWS MediaConvert cómo va la transcodificación de un video y
 * actualiza el asset (READY / FAILED). Solo admin. Hace falta porque el aviso
 * en tiempo real (`mediaStatusUpdate`) no está en la API: sin esta llamada un
 * video puede quedarse en TRANSCODING.
 */
export async function syncTranscode(id) {
  const data = await graphqlRequest(SYNC_TRANSCODE, { id }, { auth: true });
  return data.mediaAssetSyncTranscode;
}

/**
 * Pide el paquete HLS autofirmado de un video READY. El backend devuelve el
 * manifest maestro (con marcadores `rendition:<idx>`) + las variantes con los
 * segmentos .ts ya firmados por CloudFront. Requiere idToken con rol autorizado.
 * @returns {Promise<{master:string, renditions:{content:string}[], expiresIn:number}>}
 */
export async function fetchHlsPackage(id) {
  const data = await graphqlRequest(HLS_PACKAGE, { id }, { auth: true });
  return data.mediaAssetHlsPackage;
}

/**
 * Convierte un paquete HLS firmado en una blob URL cargable por hls.js.
 * Crea un blob por cada variante, sustituye los marcadores `rendition:<idx>`
 * del maestro por sus blob URLs, y devuelve la blob URL del maestro junto con
 * un `revoke()` para liberar los objetos cuando el reproductor se desmonte.
 * @param {{master:string, renditions:{content:string}[]}} pkg
 * @returns {{ url:string, revoke:()=>void }}
 */
export function hlsPackageToBlobUrl(pkg) {
  const urls = [];
  const make = (text) => {
    const u = URL.createObjectURL(new Blob([text], { type: "application/vnd.apple.mpegurl" }));
    urls.push(u);
    return u;
  };

  const renditionUrls = (pkg.renditions || []).map((r) => make(r.content));
  const master = (pkg.master || "").replace(
    /^rendition:(\d+)\s*$/gm,
    (_, idx) => renditionUrls[Number(idx)] ?? "",
  );
  const masterUrl = make(master);

  return {
    url: masterUrl,
    revoke: () => urls.forEach((u) => URL.revokeObjectURL(u)),
  };
}

const APPROVE_ASSET = `
  mutation MediaAssetApprove($id: ID!) {
    mediaAssetApprove(id: $id) { ${ASSET_FIELDS} }
  }
`;

const REJECT_ASSET = `
  mutation MediaAssetReject($id: ID!, $reason: String) {
    mediaAssetReject(id: $id, reason: $reason) { ${ASSET_FIELDS} }
  }
`;

/** Aprueba un asset (lo publica). */
export async function approveAsset(id) {
  const data = await graphqlRequest(APPROVE_ASSET, { id }, { auth: true });
  return data.mediaAssetApprove;
}

/** Rechaza un asset, con un motivo opcional. */
export async function rejectAsset(id, reason) {
  const data = await graphqlRequest(REJECT_ASSET, { id, reason: reason || undefined }, { auth: true });
  return data.mediaAssetReject;
}

/** Tipos de entidad dueña soportados por el backend (enum MediaOwnerType). */
export const OWNER_TYPES = [
  "TEAM",
  "PLAYER",
  "COACH",
  "REFEREE",
  "MATCH",
  "MATCH_EVENT",
  "NEWS",
  "COMPETITION",
  "FEDERATION",
  "STADIUM",
  "ACADEMY",
  "AGENT",
];
