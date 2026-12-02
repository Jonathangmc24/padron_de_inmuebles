"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ChevronLeft, AlertTriangle, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SelectPersonalizado } from "@/components/shared/SelectPersonalizado";

interface ReporteDetalle {
  id: string;
  categoria: string;
  titulo: string;
  descripcion: string;
  estatus: string;
  creadoEn: string;
  actualizadoEn: string;
  inmueble: { id: string; noControlGbi: string; nombre: string | null; direccionCompleta: string | null };
  evidencias: { id: string; url: string; nombreArchivo: string | null }[];
  reportadoPor: { id: string; nombre: string; apellido: string } | null;
  mantenimiento: { id: string; tipo: string; descripcion: string; fecha: string } | null;
}

const OPCIONES_ESTATUS = ["PENDIENTE", "EN_REVISION", "RESUELTO"];
const ETIQUETAS_ESTATUS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_REVISION: "En revisión",
  RESUELTO: "Resuelto",
};
const COLORES_ESTATUS: Record<string, string> = {
  PENDIENTE: "bg-amber-100 text-amber-800",
  EN_REVISION: "bg-blue-100 text-blue-800",
  RESUELTO: "bg-green-100 text-green-800",
};
const ETIQUETAS_CATEGORIA: Record<string, string> = {
  ELECTRICA: "Eléctrica",
  ESTRUCTURAL: "Estructural",
  AGUA_DRENAJE: "Agua y drenaje",
  RED_TELECOM: "Red y telecomunicaciones",
  OTRO: "Otro",
};

function fechaHora(valor: string): string {
  return new Date(valor).toLocaleString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DetalleReporte() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [reporte, setReporte] = useState<ReporteDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fotoAbierta, setFotoAbierta] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/reportes/${id}`)
      .then(async (res) => {
        if (res.status === 404) throw new Error("El reporte no existe o fue eliminado");
        if (!res.ok) throw new Error("No se pudo cargar el reporte");
        return res.json();
      })
      .then((data: ReporteDetalle) => setReporte(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Ocurrió un error"))
      .finally(() => setCargando(false));
  }, [id]);

  async function cambiarEstatus(estatus: string) {
    if (!reporte) return;
    setError(null);
    try {
      const res = await fetch(`/api/reportes/${reporte.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estatus }),
      });
      if (!res.ok) throw new Error("No se pudo cambiar el estatus");
      setReporte({ ...reporte, estatus, actualizadoEn: new Date().toISOString() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error");
    }
  }

  async function eliminar() {
    if (!reporte) return;
    if (!window.confirm("¿Seguro que quieres eliminar este reporte?")) return;
    setEliminando(true);
    setError(null);
    try {
      const res = await fetch(`/api/reportes/${reporte.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar el reporte");
      window.location.href = "/reportes";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error");
      setEliminando(false);
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Header title="Detalle del reporte" />

      <main className="px-4 py-6 sm:px-8 sm:py-8 lg:px-[10mm] lg:py-[10mm]">
        <a
          href="/reportes"
          className="mb-4 inline-flex items-center gap-1 text-sm font-semibold"
          style={{ color: "#7B2645" }}
        >
          <ChevronLeft className="h-4 w-4" />
          Volver a Reportes
        </a>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {cargando ? (
          <div className="h-64 animate-pulse rounded-xl bg-gray-200" />
        ) : reporte ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-gray-900">{reporte.titulo}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        COLORES_ESTATUS[reporte.estatus] ?? "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {ETIQUETAS_ESTATUS[reporte.estatus] ?? reporte.estatus}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {ETIQUETAS_CATEGORIA[reporte.categoria] ?? reporte.categoria}
                  </p>
                </div>

                <div className="w-48 shrink-0">
                  <label className="mb-1.5 block text-xs text-gray-500">Estatus</label>
                  <SelectPersonalizado
                    value={ETIQUETAS_ESTATUS[reporte.estatus] ?? reporte.estatus}
                    onChange={(etiqueta) => {
                      const valor = Object.entries(ETIQUETAS_ESTATUS).find(([, v]) => v === etiqueta)?.[0];
                      if (valor && valor !== reporte.estatus) cambiarEstatus(valor);
                    }}
                    placeholder="Estatus"
                    opciones={OPCIONES_ESTATUS.map((s) => ETIQUETAS_ESTATUS[s])}
                    variante="filtro"
                  />
                </div>
              </div>

              <h3 className="mb-1.5 mt-6 text-xs font-medium uppercase tracking-wider" style={{ color: "#7B2645" }}>
                Descripción
              </h3>
              <p className="whitespace-pre-wrap text-sm text-gray-700">{reporte.descripcion}</p>

              <div className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Reportado</p>
                  <p className="text-gray-800">{fechaHora(reporte.creadoEn)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Última actualización</p>
                  <p className="text-gray-800">{fechaHora(reporte.actualizadoEn)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Reportado por</p>
                  <p className="text-gray-800">
                    {reporte.reportadoPor
                      ? `${reporte.reportadoPor.nombre} ${reporte.reportadoPor.apellido}`
                      : "Sin registrar"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h3 className="mb-3 text-xs font-medium uppercase tracking-wider" style={{ color: "#7B2645" }}>
                Inmueble
              </h3>
              <p className="text-sm font-semibold text-gray-900">
                GBI {reporte.inmueble.noControlGbi}
                {reporte.inmueble.nombre ? ` · ${reporte.inmueble.nombre}` : ""}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {reporte.inmueble.direccionCompleta ?? "Sin dirección registrada"}
              </p>
              <a
                href={`/padron-inmuebles/${encodeURIComponent(reporte.inmueble.noControlGbi)}`}
                className="mt-3 inline-block text-sm font-semibold"
                style={{ color: "#7B2645" }}
              >
                Ver expediente del inmueble
              </a>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h3 className="mb-3 text-xs font-medium uppercase tracking-wider" style={{ color: "#7B2645" }}>
                Evidencia fotográfica
              </h3>
              {reporte.evidencias.length === 0 ? (
                <p className="text-sm text-gray-500">Este reporte no tiene fotos.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {reporte.evidencias.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setFotoAbierta(ev.url)}
                      className="h-32 w-32 overflow-hidden rounded-lg border border-gray-200 hover:border-gray-400"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ev.url} alt={ev.nombreArchivo ?? "Evidencia"} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {reporte.mantenimiento && (
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h3 className="mb-3 text-xs font-medium uppercase tracking-wider" style={{ color: "#7B2645" }}>
                  Mantenimiento asociado
                </h3>
                <p className="text-sm text-gray-800">
                  {reporte.mantenimiento.tipo === "PREVENTIVO" ? "Preventivo" : "Correctivo"} ·{" "}
                  {new Date(reporte.mantenimiento.fecha).toLocaleDateString("es-MX")}
                </p>
                <p className="mt-1 text-sm text-gray-600">{reporte.mantenimiento.descripcion}</p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={eliminar}
                disabled={eliminando}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {eliminando ? "Eliminando…" : "Eliminar reporte"}
              </button>
            </div>
          </div>
        ) : null}
      </main>

      {fotoAbierta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setFotoAbierta(null)}
          role="dialog"
          aria-label="Foto ampliada"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fotoAbierta} alt="Evidencia ampliada" className="max-h-full max-w-full rounded-lg object-contain" />
        </div>
      )}
    </div>
  );
}