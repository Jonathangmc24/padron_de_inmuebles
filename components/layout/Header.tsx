"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { Menu, Home, ClipboardList, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type RolUsuario = "ADMINISTRADOR" | "REGIONAL" | "GERENCIA_ESTATAL" | "OFICINA";

interface UsuarioSesion {
  nombre: string;
  apellido: string;
  rol: RolUsuario;
}

const ROL_LABEL: Record<RolUsuario, string> = {
  ADMINISTRADOR: "Administrador",
  REGIONAL: "Regional",
  GERENCIA_ESTATAL: "Gerencia estatal",
  OFICINA: "Oficina",
};

function getIniciales(usuario: UsuarioSesion | null): string {
  if (!usuario) return "";
  const inicialNombre = usuario.nombre?.trim().charAt(0) ?? "";
  const inicialApellido = usuario.apellido?.trim().charAt(0) ?? "";
  return `${inicialNombre}${inicialApellido}`.toUpperCase();
}

// Rutas del menú de navegación — ajustar a las rutas reales del proyecto
const navGroups = [
  {
    label: "PRINCIPAL",
    items: [
      { label: "Panel de inicio", href: "/" },
      { label: "Padron de inmuebles", href: "/padron-inmuebles" },
      { label: "Expediente", href: "/expediente" },
    ],
  },
  {
    label: "GESTIÓN",
    items: [
      { label: "Jurídico y regularización", href: "/juridico-regularizacion" },
      { label: "Mantenimiento y gastos", href: "/mantenimiento-gastos" },
      { label: "Protección civil y riesgos", href: "/proteccion-civil" },
      { label: "Información financiera", href: "/informacion-financiera" },
      { label: "Reportes de incidencias", href: "/reportes" },
    ],
  },
];

const capturaAction = { label: "+ Alta de inmueble", href: "/inmuebles/nuevo" };

interface HeaderProps {
  /** Ya no se muestra en el header — ahora cada pantalla lo despliega en su propio contenido */
  title?: string;
  /** Ya no se muestra en el header, se deja por compatibilidad con las pantallas que lo pasan */
  iniciales?: string;
}

const accesosDirectos = [
  { label: "Panel de inicio", href: "/", Icono: Home },
  { label: "Padrón de inmuebles", href: "/padron-inmuebles", Icono: ClipboardList },
];

export function Header({}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setUsuario)
      .catch(() => setUsuario(null));
  }, []);

  async function onCerrarSesion() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className="relative flex items-center justify-between px-4 py-5 sm:px-6 sm:py-6"
      style={{ backgroundColor: "#611830" }}
    >
      {menuAbierto && (
        <div
          className="fixed inset-0 z-40 bg-black/50 transition-opacity"
          onClick={() => setMenuAbierto(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex items-center gap-2">
        <div className="relative h-11 w-25 shrink-0 sm: sm:rounded-full">
          {/* Coloca tu archivo en /public (ej. /public/logo-favicon.png) y ajusta el src */}
          <Image
            src="/logo_gob_mx.png"
            alt="Gobierno de México"
            fill
            sizes="50px"
            className="object-contain"
          />
        </div>
      </div>

      <div className="relative z-50 flex items-center gap-3 sm:gap-4">
        {accesosDirectos.map(({ label, href, Icono }) => {
          const activo = pathname === href;
          return (
            <a
              key={href}
              href={href}
              aria-label={label}
              title={label}
              className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
              style={
                activo
                  ? { backgroundColor: "#EEE4E7", color: "#7B2645" }
                  : { color: "rgba(255,255,255,0.9)" }
              }
            >
              <Icono className="h-[18px] w-[18px]" />
            </a>
          );
        })}

        <span className="h-5 w-px bg-white/20" aria-hidden="true" />

        {usuario && (
          <div
            className="hidden h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white sm:flex"
            style={{ backgroundColor: "#A8486B" }}
            title={`${usuario.nombre} ${usuario.apellido} · ${ROL_LABEL[usuario.rol]}`}
          >
            {getIniciales(usuario)}
          </div>
        )}

        <DropdownMenu open={menuAbierto} onOpenChange={setMenuAbierto}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Abrir menú de navegación"
              className="text-white/90 transition hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={10}
            className="z-50 w-72 max-w-[85vw] rounded-2xl border-none p-3 shadow-2xl"
            style={{ backgroundColor: "#6B1535" }}
          >
            {navGroups.map((group, gi) => (
              <div key={group.label} className={gi > 0 ? "mt-4" : ""}>
                <p
                  className="px-3 pb-1.5 text-[11px] font-bold tracking-wider"
                  style={{ color: "#E1B9C7" }}
                >
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const activo = pathname === item.href;
                  return (
                    <DropdownMenuItem
                      key={item.href}
                      asChild
                      className="mb-0.5 cursor-pointer rounded-lg p-0 focus:bg-transparent"
                    >
                      <a
                        href={item.href}
                        className="block rounded-lg px-3 py-2.5 text-sm transition-colors"
                        style={
                          activo
                            ? { backgroundColor: "#EEE4E7", color: "#7B2645", fontWeight: 600 }
                            : { color: "#FFFFFF" }
                        }
                      >
                        {item.label}
                      </a>
                    </DropdownMenuItem>
                  );
                })}
              </div>
            ))}

            <div className="mt-4">
              <p
                className="px-3 pb-2 text-[11px] font-bold tracking-wider"
                style={{ color: "#E1B9C7" }}
              >
                CAPTURA
              </p>
              <DropdownMenuItem asChild className="cursor-pointer rounded-full p-0 focus:bg-transparent">
                <a
                  href={capturaAction.href}
                  className="block rounded-full px-4 py-2.5 text-center text-sm font-semibold"
                  style={{ backgroundColor: "#E1D0D7", color: "#6B1535" }}
                >
                  {capturaAction.label}
                </a>
              </DropdownMenuItem>
            </div>

            <div className="mt-4 border-t border-white/15 pt-3">
              {usuario && (
                <p className="px-3 pb-2 text-xs text-white/70">
                  {usuario.nombre} {usuario.apellido}
                  <span className="block text-[11px] text-white/50">
                    {ROL_LABEL[usuario.rol]}
                  </span>
                </p>
              )}
              <DropdownMenuItem
                onClick={onCerrarSesion}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-white/90 focus:bg-white/10 focus:text-white"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Cerrar sesión
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}