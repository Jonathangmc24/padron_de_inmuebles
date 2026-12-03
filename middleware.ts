import { NextRequest, NextResponse } from "next/server";
import { leerTokenSesion, SESSION_COOKIE } from "@/lib/auth-session";

// Este middleware corre en el runtime Edge de Vercel, por eso
// lib/auth-session.ts está escrito solo con Web Crypto (sin el módulo
// "crypto" de Node). No importar aquí nada que dependa de Node.js.

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const esRutaPublica =
    pathname === "/login" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico";

  if (esRutaPublica) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const sesion = await leerTokenSesion(token);

  if (!sesion) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Excluye archivos estáticos (imágenes, etc.) además de _next.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp)$).*)"],
};
