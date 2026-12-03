import { NextRequest, NextResponse } from "next/server";
import { TipoMantenimiento } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const TIPOS = Object.values(TipoMantenimiento) as string[];

type Contexto = { params: Promise<{ id: string }> };

// GET /api/mantenimientos/:id
export async function GET(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const mantenimiento = await prisma.mantenimiento.findFirst({
    where: { id, eliminado: false },
    include: { inmueble: { select: { id: true, noControlGbi: true, nombre: true } } },
  });

  if (!mantenimiento) {
    return NextResponse.json({ message: "Mantenimiento no encontrado" }, { status: 404 });
  }
  return NextResponse.json(mantenimiento);
}

// PATCH /api/mantenimientos/:id  (JSON) — edita el mantenimiento
// Campos opcionales: tipo, descripcion, costo, fecha
export async function PATCH(request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  const datos = await request.json().catch(() => null);
  if (!datos) {
    return NextResponse.json({ message: "Cuerpo de la petición no válido" }, { status: 400 });
  }

  const existente = await prisma.mantenimiento.findFirst({
    where: { id, eliminado: false },
    select: { id: true },
  });
  if (!existente) {
    return NextResponse.json({ message: "Mantenimiento no encontrado" }, { status: 404 });
  }

  if (datos.tipo !== undefined && !TIPOS.includes(datos.tipo)) {
    return NextResponse.json({ message: "Tipo de mantenimiento no válido" }, { status: 400 });
  }
  if (datos.descripcion !== undefined && !String(datos.descripcion).trim()) {
    return NextResponse.json({ message: "La descripción no puede estar vacía" }, { status: 400 });
  }

  const mantenimiento = await prisma.mantenimiento.update({
    where: { id },
    data: {
      ...(datos.tipo !== undefined ? { tipo: datos.tipo as TipoMantenimiento } : {}),
      ...(datos.descripcion !== undefined ? { descripcion: String(datos.descripcion).trim() } : {}),
      ...(datos.costo !== undefined ? { costo: datos.costo ? Number(datos.costo) : null } : {}),
      ...(datos.fecha !== undefined ? { fecha: new Date(datos.fecha) } : {}),
    },
  });

  return NextResponse.json(mantenimiento);
}

// DELETE /api/mantenimientos/:id — baja lógica (solo marca eliminado=true, nunca borra)
export async function DELETE(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const existente = await prisma.mantenimiento.findFirst({
    where: { id, eliminado: false },
    select: { id: true },
  });
  if (!existente) {
    return NextResponse.json({ message: "Mantenimiento no encontrado" }, { status: 404 });
  }

  await prisma.mantenimiento.update({ where: { id }, data: { eliminado: true } });
  return NextResponse.json({ message: "Mantenimiento eliminado" });
}
