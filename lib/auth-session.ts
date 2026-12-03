// -----------------------------------------------------------------------
// Sesión firmada (cookie) — SOLO usa Web Crypto (SubtleCrypto / TextEncoder
// / btoa / atob), que están disponibles tanto en runtime Node.js como en
// el runtime Edge de Next.js (usado por middleware.ts).
//
// IMPORTANTE: este archivo NO debe importar el módulo "crypto" de Node
// (randomBytes, scryptSync, etc.) porque eso rompe el build en Vercel
// cuando se usa dentro de middleware.ts (Edge runtime). El hashing de
// contraseñas (que sí necesita Node) vive aparte, en lib/auth-password.ts,
// y solo se usa desde rutas API (runtime Node.js).
// -----------------------------------------------------------------------

export const SESSION_COOKIE = "padron_session";
export const SESSION_DURACION_SEGUNDOS = 60 * 60 * 8; // 8 horas

export type RolUsuario = "ADMINISTRADOR" | "REGIONAL" | "GERENCIA_ESTATAL" | "OFICINA";

export interface SesionUsuario {
  id: string;
  username: string;
  nombre: string;
  apellido: string;
  rol: RolUsuario;
  dirRegional: string | null;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "Falta la variable de entorno AUTH_SECRET. Defínela en .env.local y en Vercel (Settings → Environment Variables) antes de usar el login. Debe ser una cadena larga y aleatoria."
    );
  }
  return secret;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(texto: string): Uint8Array {
  const relleno = (4 - (texto.length % 4)) % 4;
  const base64 = texto.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(relleno);
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function getClaveHmac(): Promise<CryptoKey> {
  const secreto = new TextEncoder().encode(getSecret());
  return crypto.subtle.importKey("raw", secreto, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

async function firmar(payload: string): Promise<string> {
  const clave = await getClaveHmac();
  const firma = await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(payload));
  return base64UrlEncode(new Uint8Array(firma));
}

/** Crea el token de sesión firmado que se guarda en la cookie httpOnly. */
export async function crearTokenSesion(datos: Omit<SesionUsuario, "exp">): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DURACION_SEGUNDOS;
  const sesion: SesionUsuario = { ...datos, exp };
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify(sesion)));
  const firma = await firmar(payload);
  return `${payload}.${firma}`;
}

/** Valida la firma y la expiración de un token de sesión. Devuelve null si no es válido. */
export async function leerTokenSesion(
  token: string | undefined | null
): Promise<SesionUsuario | null> {
  if (!token) return null;
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const [payload, firma] = partes;
  if (!payload || !firma) return null;

  let firmaEsperada: string;
  try {
    firmaEsperada = await firmar(payload);
  } catch {
    return null;
  }

  if (firmaEsperada.length !== firma.length) return null;

  // Comparación en tiempo constante para evitar timing attacks.
  let diferencia = 0;
  for (let i = 0; i < firmaEsperada.length; i++) {
    diferencia |= firmaEsperada.charCodeAt(i) ^ firma.charCodeAt(i);
  }
  if (diferencia !== 0) return null;

  try {
    const sesion = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))) as SesionUsuario;
    if (!sesion.exp || sesion.exp < Math.floor(Date.now() / 1000)) return null;
    return sesion;
  } catch {
    return null;
  }
}
