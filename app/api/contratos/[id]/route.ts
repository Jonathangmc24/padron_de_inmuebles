import { NextRequest, NextResponse } from "next/server";
import { EstatusContrato, TipoContrato } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const TIPOS = Object.values(TipoContrato) as string[];
const ESTATUS = Object.values(EstatusContrato) as string[];

type Contexto = { params: Promise<{ id: string }> };

// GET /api/contratos/:id
export async function GET(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const contrato = await prisma.contrato.findFirst({
    where: { id, eliminado: false },
    include: { inmueble: { select: { id: true, noControlGbi: true, nombre: true } } },
  });

  if (!contrato) {
    return NextResponse.json({ message: "Contrato no encontrado" }, { status: 404 });
  }
  return NextResponse.json(contrato);
}

// PATCH /api/contratos/:id  (JSON) — edita el contrato
// Campos opcionales: tipo, arrendatario, montoRenta, fechaInicio, fechaFin, estatus, notas
export async function PATCH(request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  const datos = await request.json().catch(() => null);
  if (!datos) {
    return NextResponse.json({ message: "Cuerpo de la petición no válido" }, { status: 400 });
  }

  const existente = await prisma.contrato.findFirst({ where: { id, eliminado: false }, select: { id: true } });
  if (!existente) {
    return NextResponse.json({ message: "Contrato no encontrado" }, { status: 404 });
  }

  if (datos.tipo !== undefined && !TIPOS.includes(datos.tipo)) {
    return NextResponse.json({ message: "Tipo de contrato no válido" }, { status: 400 });
  }
  if (datos.estatus !== undefined && !ESTATUS.includes(datos.estatus)) {
    return NextResponse.json({ message: "Estatus no válido" }, { status: 400 });
  }

  const contrato = await prisma.contrato.update({
    where: { id },
    data: {
      ...(datos.tipo !== undefined ? { tipo: datos.tipo as TipoContrato } : {}),
      ...(datos.arrendatario !== undefined ? { arrendatario: datos.arrendatario || null } : {}),
      ...(datos.montoRenta !== undefined
        ? { montoRenta: datos.montoRenta ? Number(datos.montoRenta) : null }
        : {}),
      ...(datos.fechaInicio !== undefined
        ? { fechaInicio: datos.fechaInicio ? new Date(datos.fechaInicio) : null }
        : {}),
      ...(datos.fechaFin !== undefined ? { fechaFin: datos.fechaFin ? new Date(datos.fechaFin) : null } : {}),
      ...(datos.estatus !== undefined ? { estatus: datos.estatus as EstatusContrato } : {}),
      ...(datos.notas !== undefined ? { notas: datos.notas || null } : {}),
    },
  });

  return NextResponse.json(contrato);
}

// DELETE /api/contratos/:id — baja lógica (solo marca eliminado=true, nunca borra)
export async function DELETE(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;

  const existente = await prisma.contrato.findFirst({ where: { id, eliminado: false }, select: { id: true } });
  if (!existente) {
    return NextResponse.json({ message: "Contrato no encontrado" }, { status: 404 });
  }

  await prisma.contrato.update({ where: { id }, data: { eliminado: true } });
  return NextResponse.json({ message: "Contrato eliminado" });
}
