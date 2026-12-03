// -----------------------------------------------------------------------
// Integración con el API "Control Único de Accesos" de SEPOMEX.
//
// Este API NO valida contraseña: solo devuelve, para un nombre de
// usuario dado, el/los perfil(es)/sistema(s) que tiene asignados. Por
// eso en Padrón de Inmuebles se usa ÚNICAMENTE para sincronizar el rol
// del usuario — la autenticación (usuario + contraseña) la hace nuestra
// propia base de datos (ver lib/auth-password.ts y
// app/api/auth/login/route.ts).
//
// Credenciales de la app (User/Pwd fijos que exige el API) y URL base
// SIEMPRE deben venir de variables de entorno. Nunca deben quedar
// escritas en el código fuente ni subirse al repositorio.
//   SEPOMEX_API_BASE_URL  -> https://www.correosdemexico.com.mx/Unipoli/api
//   SEPOMEX_API_USER      -> IngresoAPIAcceso
//   SEPOMEX_API_PWD       -> (la proporcionada por SEPOMEX)
// -----------------------------------------------------------------------

import type { RolUsuario } from "@/lib/auth-session";

const PERFIL_A_ROL: Record<string, RolUsuario> = {
  "205": "ADMINISTRADOR", // Administrador — ve todo
  "206": "REGIONAL", // Regional — solo su región
  "207": "GERENCIA_ESTATAL", // Gerencia estatal — solo su gerencia
  "208": "OFICINA", // Oficina — solo su oficina
};

export interface PerfilSepomex {
  /** Rol ya traducido a los roles internos de la app, o null si no se reconoce el perfil. */
  rol: RolUsuario | null;
  /** Código de perfil tal como lo devuelve el API (ej. "205"). */
  perfilCodigo: string | null;
  /** Nombre/descripción del perfil si el API lo incluye. */
  perfilNombre: string | null;
  /** Respuesta cruda del API, por si se necesita depurar o extraer otro campo. */
  crudo: unknown;
}

/**
 * Consulta el API de Control Único de Accesos de SEPOMEX para obtener
 * el perfil/rol de un usuario.
 *
 * NOTA: la forma exacta del JSON que devuelve /SistemasUsuario debe
 * confirmarse contra la respuesta real de Postman (la que compartió
 * SEPOMEX para el usuario SIPAIReg) y ajustar aquí los nombres de campo
 * (IdPerfil / ClavePerfil / Perfil, etc.) si no coinciden.
 */
export async function consultarPerfilSepomex(username: string): Promise<PerfilSepomex> {
  const baseUrl = process.env.SEPOMEX_API_BASE_URL;
  const user = process.env.SEPOMEX_API_USER;
  const pwd = process.env.SEPOMEX_API_PWD;

  if (!baseUrl || !user || !pwd) {
    throw new Error(
      "Faltan variables de entorno para el API de SEPOMEX (SEPOMEX_API_BASE_URL, SEPOMEX_API_USER, SEPOMEX_API_PWD)."
    );
  }

  const res = await fetch(`${baseUrl}/SistemasUsuario`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ User: user, Pwd: pwd, Usuario: username }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`El API de Control de Accesos respondió con estado ${res.status}`);
  }

  const data: unknown = await res.json();

  // El API puede devolver un arreglo (un registro por sistema asignado)
  // o un único objeto. Se toma el primer registro disponible.
  const lista = Array.isArray(data) ? data : [data];
  const primero = (lista[0] ?? {}) as Record<string, unknown>;

  const perfilCodigoRaw = primero["IdPerfil"] ?? primero["ClavePerfil"] ?? primero["Perfil"] ?? null;
  const perfilCodigo = perfilCodigoRaw !== null && perfilCodigoRaw !== undefined ? String(perfilCodigoRaw) : null;

  const perfilNombreRaw = primero["NombrePerfil"] ?? primero["DescripcionPerfil"] ?? null;
  const perfilNombre = typeof perfilNombreRaw === "string" ? perfilNombreRaw : null;

  return {
    rol: perfilCodigo ? PERFIL_A_ROL[perfilCodigo] ?? null : null,
    perfilCodigo,
    perfilNombre,
    crudo: data,
  };
}
