import { NextRequest, NextResponse } from "next/server";
import { NivelRiesgo } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const NIVELES = Object.values(NivelRiesgo) as string[];

type Contexto = { params: Promise<{ id: string }> };

// GET /api/cedulas-riesgo/:id
export async function GET(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const cedula = await prisma.cedulaRiesgo.findFirst({
    where: { id, eliminado: false },
    include: { inmueble: { select: { id: true, noControlGbi: true, nombre: true } } },
  });

  if (!cedula) {
    return NextResponse.json({ message: "Cédula de riesgo no encontrada" }, { status: 404 });
  }
  return NextResponse.json(cedula);
}

// PATCH /api/cedulas-riesgo/:id  (JSON) — edita la cédula de riesgo
// Campos opcionales: nivelRiesgo, extintoresVigentes, hidrantesVigentes,
//                    materialesPeligrosos, accesibilidad, observaciones
export async function PATCH(request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  const datos = await request.json().catch(() => null);
  if (!datos) {
    return NextResponse.json({ message: "Cuerpo de la petición no válido" }, { status: 400 });
  }

  const existente = await prisma.cedulaRiesgo.findFirst({
    where: { id, eliminado: false },
    select: { id: true },
  });
  if (!existente) {
    return NextResponse.json({ message: "Cédula de riesgo no encontrada" }, { status: 404 });
  }

  if (datos.nivelRiesgo !== undefined && !NIVELES.includes(datos.nivelRiesgo)) {
    return NextResponse.json({ message: "Nivel de riesgo no válido" }, { status: 400 });
  }

  const cedula = await prisma.cedulaRiesgo.update({
    where: { id },
    data: {
      ...(datos.nivelRiesgo !== undefined ? { nivelRiesgo: datos.nivelRiesgo as NivelRiesgo } : {}),
      ...(datos.extintoresVigentes !== undefined
        ? { extintoresVigentes: Boolean(datos.extintoresVigentes) }
        : {}),
      ...(datos.hidrantesVigentes !== undefined
        ? { hidrantesVigentes: Boolean(datos.hidrantesVigentes) }
        : {}),
      ...(datos.materialesPeligrosos !== undefined
        ? { materialesPeligrosos: Boolean(datos.materialesPeligrosos) }
        : {}),
      ...(datos.accesibilidad !== undefined ? { accesibilidad: Boolean(datos.accesibilidad) } : {}),
      ...(datos.observaciones !== undefined ? { observaciones: datos.observaciones || null } : {}),
    },
  });

  return NextResponse.json(cedula);
}

// DELETE /api/cedulas-riesgo/:id — baja lógica (solo marca eliminado=true, nunca borra)
export async function DELETE(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const existente = await prisma.cedulaRiesgo.findFirst({
    where: { id, eliminado: false },
    select: { id: true },
  });
  if (!existente) {
    return NextResponse.json({ message: "Cédula de riesgo no encontrada" }, { status: 404 });
  }

  await prisma.cedulaRiesgo.update({ where: { id }, data: { eliminado: true } });
  return NextResponse.json({ message: "Cédula de riesgo eliminada" });
}
