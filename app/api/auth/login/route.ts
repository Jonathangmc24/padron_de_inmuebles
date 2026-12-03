import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth-password";
import { crearTokenSesion, SESSION_COOKIE, SESSION_DURACION_SEGUNDOS } from "@/lib/auth-session";
import { consultarPerfilSepomex } from "@/lib/sepomex";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return NextResponse.json({ message: "Usuario y contraseña son obligatorios" }, { status: 400 });
  }

  const usuario = await prisma.usuario.findUnique({ where: { username } });

  // Mensaje genérico a propósito: no revelar si fue el usuario o la
  // contraseña lo que falló.
  if (!usuario || !usuario.activo) {
    return NextResponse.json({ message: "Usuario o contraseña incorrectos" }, { status: 401 });
  }

  const passwordValida = verifyPassword(password, usuario.passwordHash);
  if (!passwordValida) {
    return NextResponse.json({ message: "Usuario o contraseña incorrectos" }, { status: 401 });
  }

  let rol = usuario.rol;
  let dirRegional = usuario.dirRegional;

  // Se intenta sincronizar el rol con el API de SEPOMEX en cada login.
  // Si el API no responde (VPN caída, mantenimiento, etc.) el login NO
  // se bloquea: se sigue usando el rol que ya estaba guardado localmente.
  try {
    const perfil = await consultarPerfilSepomex(usuario.username);
    if (perfil.rol) {
      rol = perfil.rol;
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { rol: perfil.rol, perfilSepomexCodigo: perfil.perfilCodigo },
      });
    }
  } catch (err) {
    console.error("No se pudo sincronizar el rol con el API de SEPOMEX:", err);
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { ultimoAcceso: new Date() },
  });

  const token = await crearTokenSesion({
    id: usuario.id,
    username: usuario.username,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    rol,
    dirRegional,
  });

  const response = NextResponse.json({
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    rol,
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURACION_SEGUNDOS,
  });

  return response;
}
