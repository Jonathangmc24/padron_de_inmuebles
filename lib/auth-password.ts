// -----------------------------------------------------------------------
// Hash y verificación de contraseñas — usa el módulo "crypto" de Node.js
// (scrypt). Este archivo SOLO debe importarse desde rutas API (runtime
// Node.js, el que usan por defecto los route handlers de app/api/**),
// NUNCA desde middleware.ts (runtime Edge), porque el módulo "crypto" de
// Node no existe ahí y rompe el build en Vercel.
// -----------------------------------------------------------------------

import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const SCRYPT_KEYLEN = 64;

/** Genera un hash seguro de una contraseña en texto plano, listo para guardar en BD. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

/** Verifica una contraseña en texto plano contra un hash generado por hashPassword(). */
export function verifyPassword(password: string, almacenado: string): boolean {
  const [salt, hash] = almacenado.split(":");
  if (!salt || !hash) return false;

  const hashIntento = scryptSync(password, salt, SCRYPT_KEYLEN);
  const hashGuardado = Buffer.from(hash, "hex");

  if (hashIntento.length !== hashGuardado.length) return false;
  return timingSafeEqual(hashIntento, hashGuardado);
}
