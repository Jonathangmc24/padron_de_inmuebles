// -----------------------------------------------------------------------
// Script para crear (o resetear la contraseña de) un usuario de Padrón de
// Inmuebles. No hay registro desde la pantalla de login a propósito: los
// usuarios los da de alta un administrador, aquí o directo en la BD.
//
// Uso (desde la raíz del proyecto, con las variables de entorno cargadas,
// p. ej. con `npx dotenv -e .env.local -- npx tsx scripts/crear-usuario.ts`):
//
//   npx tsx scripts/crear-usuario.ts <username> <password> <nombre> <apellido> [rol] [dirRegional]
//
// Ejemplo:
//   npx tsx scripts/crear-usuario.ts SIPAIADMIN "ClaveSegura123!" Jonathan GM ADMINISTRADOR
//
// Si ya existe un usuario con ese username, se actualiza su contraseña,
// nombre y apellido (no se crea uno duplicado).
//
// El rol es opcional: si no se indica, el próximo login intentará
// sincronizarlo automáticamente contra el API de SEPOMEX (ver
// lib/sepomex.ts). Si se indica, se usa ese valor hasta el siguiente login.
// -----------------------------------------------------------------------

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth-password";

const prisma = new PrismaClient();

const ROLES_VALIDOS = ["ADMINISTRADOR", "REGIONAL", "GERENCIA_ESTATAL", "OFICINA"] as const;

async function main() {
  const [username, password, nombre, apellido, rolArg, dirRegional] = process.argv.slice(2);

  if (!username || !password || !nombre || !apellido) {
    console.error(
      "Uso: npx tsx scripts/crear-usuario.ts <username> <password> <nombre> <apellido> [rol] [dirRegional]"
    );
    console.error(`Roles válidos: ${ROLES_VALIDOS.join(", ")}`);
    process.exit(1);
  }

  if (rolArg && !ROLES_VALIDOS.includes(rolArg as (typeof ROLES_VALIDOS)[number])) {
    console.error(`Rol inválido "${rolArg}". Roles válidos: ${ROLES_VALIDOS.join(", ")}`);
    process.exit(1);
  }

  const passwordHash = hashPassword(password);

  const usuario = await prisma.usuario.upsert({
    where: { username },
    update: {
      passwordHash,
      nombre,
      apellido,
      ...(rolArg ? { rol: rolArg as (typeof ROLES_VALIDOS)[number] } : {}),
      ...(dirRegional ? { dirRegional } : {}),
      activo: true,
    },
    create: {
      username,
      passwordHash,
      nombre,
      apellido,
      rol: (rolArg as (typeof ROLES_VALIDOS)[number]) ?? "OFICINA",
      dirRegional: dirRegional ?? null,
    },
  });

  console.log(`Usuario listo: ${usuario.username} (${usuario.nombre} ${usuario.apellido}) — rol: ${usuario.rol}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
