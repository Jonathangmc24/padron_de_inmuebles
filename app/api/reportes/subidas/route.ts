import { NextRequest, NextResponse } from "next/server";
import { ArchivoPorSubir, MAX_ARCHIVOS, crearSubida, validarArchivo } from "@/lib/almacenamiento";

// POST /api/reportes/subidas  (JSON)
// Campos: archivos: [{ nombre, tipo, tamano }]
// Regresa una URL firmada por foto; el navegador sube cada foto con PUT directo al bucket
// y después manda las claves en POST /api/reportes.
export async function POST(request: NextRequest) {
  const datos = await request.json().catch(() => null);
  const archivos: ArchivoPorSubir[] | undefined = datos?.archivos;

  if (!Array.isArray(archivos) || archivos.length === 0) {
    return NextResponse.json({ message: "No se recibieron archivos" }, { status: 400 });
  }
  if (archivos.length > MAX_ARCHIVOS) {
    return NextResponse.json({ message: `Máximo ${MAX_ARCHIVOS} fotos por reporte` }, { status: 400 });
  }
  for (const archivo of archivos) {
    const error = validarArchivo({
      nombre: String(archivo?.nombre ?? "archivo"),
      tipo: String(archivo?.tipo ?? ""),
      tamano: Number(archivo?.tamano),
    });
    if (error) return NextResponse.json({ message: error }, { status: 400 });
  }

  try {
    const subidas = await Promise.all(
      archivos.map((a) => crearSubida({ nombre: a.nombre, tipo: a.tipo, tamano: Number(a.tamano) }))
    );
    return NextResponse.json({ subidas });
  } catch (error) {
    console.error("Error al preparar la subida de evidencias:", error);
    return NextResponse.json({ message: "No se pudo preparar la subida de fotos" }, { status: 500 });
  }
}
