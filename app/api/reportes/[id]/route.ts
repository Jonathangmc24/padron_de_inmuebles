import { NextRequest, NextResponse } from "next/server";
import { CategoriaReporte, EstatusReporte } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { conUrls } from "@/lib/almacenamiento";

const CATEGORIAS = Object.values(CategoriaReporte) as string[];
const ESTATUS = Object.values(EstatusReporte) as string[];

type Contexto = { params: Promise<{ id: string }> };

// GET /api/reportes/:id
export async function GET(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const reporte = await prisma.reporte.findFirst({
    where: { id, eliminado: false },
    include: {
      inmueble: { select: { id: true, noControlGbi: true, nombre: true, direccionCompleta: true } },
      evidencias: true,
      reportadoPor: { select: { id: true, nombre: true, apellido: true } },
      mantenimiento: true,
    },
  });

  if (!reporte) {
    return NextResponse.json({ message: "Reporte no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ...reporte, evidencias: conUrls(reporte.evidencias) });
}

// PATCH /api/reportes/:id  (JSON) — cambia estatus y/o edita datos
// Campos opcionales: estatus, categoria, titulo, descripcion, mantenimientoId
export async function PATCH(request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  const datos = await request.json();

  const existente = await prisma.reporte.findFirst({ where: { id, eliminado: false }, select: { id: true } });
  if (!existente) {
    return NextResponse.json({ message: "Reporte no encontrado" }, { status: 404 });
  }

  if (datos.estatus !== undefined && !ESTATUS.includes(datos.estatus)) {
    return NextResponse.json({ message: "Estatus no válido" }, { status: 400 });
  }
  if (datos.categoria !== undefined && !CATEGORIAS.includes(datos.categoria)) {
    return NextResponse.json({ message: "Categoría no válida" }, { status: 400 });
  }
  if (datos.titulo !== undefined && !String(datos.titulo).trim()) {
    return NextResponse.json({ message: "El título no puede estar vacío" }, { status: 400 });
  }
  if (datos.descripcion !== undefined && !String(datos.descripcion).trim()) {
    return NextResponse.json({ message: "La descripción no puede estar vacía" }, { status: 400 });
  }
  if (datos.mantenimientoId) {
    const mantenimiento = await prisma.mantenimiento.findUnique({
      where: { id: datos.mantenimientoId },
      select: { id: true },
    });
    if (!mantenimiento) {
      return NextResponse.json({ message: "El mantenimiento no existe" }, { status: 404 });
    }
  }

  const reporte = await prisma.reporte.update({
    where: { id },
    data: {
      ...(datos.estatus !== undefined ? { estatus: datos.estatus } : {}),
      ...(datos.categoria !== undefined ? { categoria: datos.categoria } : {}),
      ...(datos.titulo !== undefined ? { titulo: String(datos.titulo).trim() } : {}),
      ...(datos.descripcion !== undefined ? { descripcion: String(datos.descripcion).trim() } : {}),
      ...(datos.mantenimientoId !== undefined ? { mantenimientoId: datos.mantenimientoId || null } : {}),
    },
    include: { evidencias: true },
  });

  return NextResponse.json({ ...reporte, evidencias: conUrls(reporte.evidencias) });
}

// DELETE /api/reportes/:id — baja lógica (solo marca eliminado=true, nunca borra)
export async function DELETE(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const existente = await prisma.reporte.findFirst({ where: { id, eliminado: false }, select: { id: true } });
  if (!existente) {
    return NextResponse.json({ message: "Reporte no encontrado" }, { status: 404 });
  }

  await prisma.reporte.update({ where: { id }, data: { eliminado: true } });
  return NextResponse.json({ message: "Reporte eliminado" });
}