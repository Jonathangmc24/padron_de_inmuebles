import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

// Reglas de las evidencias (fotos) de un reporte
export const MAX_ARCHIVOS = 5;
export const MAX_BYTES = 5 * 1024 * 1024; // 5 MB por foto

const EXTENSION_POR_TIPO: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Las fotos de pruebas locales quedan separadas de las de producción dentro del mismo bucket
const PREFIJO = process.env.NODE_ENV === "production" ? "reportes/" : "dev/reportes/";
const PATRON_CLAVE = new RegExp(`^${PREFIJO}[0-9a-f-]{36}\\.(jpg|png|webp)$`);

const SEGUNDOS_PARA_SUBIR = 10 * 60;

export interface ArchivoPorSubir {
  nombre: string;
  tipo: string;
  tamano: number;
}

export function validarArchivo(archivo: ArchivoPorSubir): string | null {
  if (!EXTENSION_POR_TIPO[archivo.tipo]) {
    return `"${archivo.nombre}": solo se permiten imágenes JPG, PNG o WEBP`;
  }
  if (!Number.isInteger(archivo.tamano) || archivo.tamano <= 0) {
    return `"${archivo.nombre}": el archivo está vacío`;
  }
  if (archivo.tamano > MAX_BYTES) {
    return `"${archivo.nombre}": pesa más de ${MAX_BYTES / 1024 / 1024} MB`;
  }
  return null;
}

// -----------------------------------------------------------------------
// Bucket en Cloudflare R2 (API compatible con S3).
// En la base solo se guarda la clave del objeto; las fotos nunca pasan por el
// servidor (Vercel limita las peticiones a 4.5 MB). El navegador las sube con
// una URL firmada y las muestra desde el dominio público del bucket (R2_URL_PUBLICA).
// Para cambiar de proveedor S3 (AWS, MinIO, etc.) solo hay que tocar este archivo.
// -----------------------------------------------------------------------

let cliente: S3Client | null = null;

function obtenerCliente(): S3Client {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
    throw new Error("Almacenamiento no configurado: faltan las variables R2_*");
  }
  cliente ??= new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });
  return cliente;
}

/**
 * Genera la URL firmada para que el navegador suba una foto con PUT.
 * La firma incluye el tipo y el tamaño, así que R2 rechaza cualquier otro archivo.
 */
export async function crearSubida(archivo: ArchivoPorSubir): Promise<{ clave: string; url: string }> {
  const clave = `${PREFIJO}${randomUUID()}.${EXTENSION_POR_TIPO[archivo.tipo]}`;
  const comando = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key: clave,
    ContentType: archivo.tipo,
    ContentLength: archivo.tamano,
  });
  const url = await getSignedUrl(obtenerCliente(), comando, {
    expiresIn: SEGUNDOS_PARA_SUBIR,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
  return { clave, url };
}

/** Confirma que la clave es nuestra y que la foto ya se subió al bucket. */
export async function verificarSubida(clave: string): Promise<boolean> {
  if (!PATRON_CLAVE.test(clave)) return false;
  try {
    await obtenerCliente().send(new HeadObjectCommand({ Bucket: process.env.R2_BUCKET, Key: clave }));
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "NotFound") return false;
    throw error;
  }
}

/** URL pública para mostrar una foto del bucket. */
export function urlParaVer(clave: string): string {
  const base = process.env.R2_URL_PUBLICA;
  if (!base) throw new Error("Almacenamiento no configurado: falta R2_URL_PUBLICA");
  return `${base.replace(/\/+$/, "")}/${clave}`;
}

/** Reemplaza la clave de cada evidencia por su URL pública, para mandarla al navegador. */
export function conUrls<T extends { clave: string }>(evidencias: T[]) {
  return evidencias.map(({ clave, ...resto }) => ({ ...resto, url: urlParaVer(clave) }));
}
