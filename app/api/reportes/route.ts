import { NextRequest, NextResponse } from "next/server";
import { CategoriaReporte, EstatusReporte } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MAX_ARCHIVOS, conUrls, verificarSubida } from "@/lib/almacenamiento";

const CATEGORIAS = Object.values(CategoriaReporte) as string[];
const ESTATUS = Object.values(EstatusReporte) as string[];

// GET /api/reportes?inmuebleId=...&estatus=PENDIENTE&categoria=ELECTRICA
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const inmuebleId = searchParams.get("inmuebleId");
  const estatus = searchParams.get("estatus");
  const categoria = searchParams.get("categoria");

  if (estatus && !ESTATUS.includes(estatus)) {
    return NextResponse.json({ message: "Estatus no válido" }, { status: 400 });
  }
  if (categoria && !CATEGORIAS.includes(categoria)) {
    return NextResponse.json({ message: "Categoría no válida" }, { status: 400 });
  }

  const reportes = await prisma.reporte.findMany({
    where: {
      eliminado: false,
      ...(inmuebleId ? { inmuebleId } : {}),
      ...(estatus ? { estatus: estatus as EstatusReporte } : {}),
      ...(categoria ? { categoria: categoria as CategoriaReporte } : {}),
    },
    include: {
      inmueble: { select: { id: true, noControlGbi: true, nombre: true } },
      evidencias: { select: { id: true, clave: true, nombreArchivo: true } },
      reportadoPor: { select: { id: true, nombre: true, apellido: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return NextResponse.json(reportes.map((r) => ({ ...r, evidencias: conUrls(r.evidencias) })));
}

// POST /api/reportes  (JSON)
// Campos: inmuebleId, categoria, titulo, descripcion,
//         evidencias: [{ clave, nombreArchivo }] (0 a 5 fotos ya subidas con /api/reportes/subidas)
export async function POST(request: NextRequest) {
  const datos = await request.json().catch(() => null);
  if (!datos) {
    return NextResponse.json({ message: "Cuerpo de la petición no válido" }, { status: 400 });
  }

  const inmuebleId = String(datos.inmuebleId ?? "").trim();
  const categoria = String(datos.categoria ?? "").trim();
  const titulo = String(datos.titulo ?? "").trim();
  const descripcion = String(datos.descripcion ?? "").trim();
  const evidencias: unknown = datos.evidencias ?? [];

  if (!inmuebleId || !categoria || !titulo || !descripcion) {
    return NextResponse.json({ message: "Faltan campos obligatorios" }, { status: 400 });
  }
  if (!CATEGORIAS.includes(categoria)) {
    return NextResponse.json({ message: "Categoría no válida" }, { status: 400 });
  }
  if (!Array.isArray(evidencias) || evidencias.some((e) => typeof e?.clave !== "string")) {
    return NextResponse.json({ message: "Evidencias no válidas" }, { status: 400 });
  }
  if (evidencias.length > MAX_ARCHIVOS) {
    return NextResponse.json({ message: `Máximo ${MAX_ARCHIVOS} fotos por reporte` }, { status: 400 });
  }
  if (new Set(evidencias.map((e) => e.clave)).size !== evidencias.length) {
    return NextResponse.json({ message: "Hay fotos repetidas" }, { status: 400 });
  }

  const inmueble = await prisma.inmueble.findUnique({ where: { id: inmuebleId }, select: { id: true } });
  if (!inmueble) {
    return NextResponse.json({ message: "El inmueble no existe" }, { status: 404 });
  }

  try {
    const subidas = await Promise.all(evidencias.map((e) => verificarSubida(e.clave)));
    if (subidas.includes(false)) {
      return NextResponse.json({ message: "Alguna foto no se subió correctamente" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error al verificar evidencias:", error);
    return NextResponse.json({ message: "No se pudieron verificar las fotos" }, { status: 500 });
  }

  const reporte = await prisma.reporte.create({
    data: {
      inmuebleId,
      categoria: categoria as CategoriaReporte,
      titulo,
      descripcion,
      // TODO: cuando exista login real, guardar aquí el usuario autenticado (reportadoPorId)
      evidencias: {
        create: evidencias.map((e) => ({
          clave: e.clave,
          nombreArchivo: typeof e.nombreArchivo === "string" ? e.nombreArchivo : null,
        })),
      },
    },
    include: { evidencias: true },
  });

  return NextResponse.json({ ...reporte, evidencias: conUrls(reporte.evidencias) }, { status: 201 });
}
