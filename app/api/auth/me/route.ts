import { NextRequest, NextResponse } from "next/server";
import { leerTokenSesion, SESSION_COOKIE } from "@/lib/auth-session";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const sesion = await leerTokenSesion(token);

  if (!sesion) {
    return NextResponse.json({ message: "No hay sesión activa" }, { status: 401 });
  }

  return NextResponse.json({
    nombre: sesion.nombre,
    apellido: sesion.apellido,
    rol: sesion.rol,
    dirRegional: sesion.dirRegional,
  });
}
