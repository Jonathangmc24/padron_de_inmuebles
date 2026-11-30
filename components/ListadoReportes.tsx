"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SelectPersonalizado } from "@/components/shared/SelectPersonalizado";

interface Reporte {
  id: string;
  categoria: string;
  titulo: string;
  descripcion: string;
  estatus: string;
  creadoEn: string;
  inmueble: { id: string; noControlGbi: string; nombre: string | null };
  evidencias: { id: string; url: string; nombreArchivo: string | null }[];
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

const FILTROS = ["TODOS", ...OPCIONES_ESTATUS];

export default function ListadoReportes() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState("TODOS");

  useEffect(() => {
    fetch("/api/reportes")
      .then((res) => {
        if (!res.ok) throw new Error("No se pudieron cargar los reportes");
        return res.json();
      })
      .then((data: Reporte[]) => setReportes(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Ocurrió un error"))
      .finally(() => setCargando(false));
  }, []);

  async function cambiarEstatus(id: string, estatus: string) {
    setError(null);
    try {
      const res = await fetch(`/api/reportes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estatus }),
      });
      if (!res.ok) throw new Error("No se pudo cambiar el estatus");
      setReportes((prev) => prev.map((r) => (r.id === id ? { ...r, estatus } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error");
    }
  }

  const visibles = filtro === "TODOS" ? reportes : reportes.filter((r) => r.estatus === filtro);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Header title="Reportes de incidencias" />

      <main className="px-4 py-6 sm:px-8 sm:py-8 lg:px-[10mm] lg:py-[10mm]">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-gray-900">Reportes de incidencias</h2>
          <a
            href="/reportes/nuevo"
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "#7B2645" }}
          >
            <Plus className="h-4 w-4" />
            Nuevo reporte
          </a>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                filtro === f ? "text-white" : "border border-gray-300 bg-white text-gray-700 hover:border-gray-400"
              }`}
              style={filtro === f ? { backgroundColor: "#7B2645" } : undefined}
            >
              {f === "TODOS" ? "Todos" : ETIQUETAS_ESTATUS[f]}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {cargando ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-200" />
            ))}
          </div>
        ) : visibles.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
            No hay reportes {filtro === "TODOS" ? "todavía" : "con este estatus"}.
          </div>
        ) : (
          <div className="space-y-3">
            {visibles.map((r) => (
              <article key={r.id} className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold">
                            <a href={`/reportes/${r.id}`} className="hover:underline" style={{ color: "#7B2645" }}>
                            {r.titulo}
                            </a>
                        </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          COLORES_ESTATUS[r.estatus] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {ETIQUETAS_ESTATUS[r.estatus] ?? r.estatus}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {ETIQUETAS_CATEGORIA[r.categoria] ?? r.categoria} · GBI {r.inmueble.noControlGbi}
                      {r.inmueble.nombre ? ` · ${r.inmueble.nombre}` : ""} ·{" "}
                      {new Date(r.creadoEn).toLocaleDateString("es-MX", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </p>
                    <p className="mt-2 text-sm text-gray-700">{r.descripcion}</p>
                  </div>

                  <div className="w-44 shrink-0">
                    <SelectPersonalizado
                      value={ETIQUETAS_ESTATUS[r.estatus] ?? r.estatus}
                      onChange={(etiqueta) => {
                        const valor = Object.entries(ETIQUETAS_ESTATUS).find(([, v]) => v === etiqueta)?.[0];
                        if (valor && valor !== r.estatus) cambiarEstatus(r.id, valor);
                      }}
                      placeholder="Estatus"
                      opciones={OPCIONES_ESTATUS.map((s) => ETIQUETAS_ESTATUS[s])}
                      variante="filtro"
                    />
                  </div>
                </div>

                {r.evidencias.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.evidencias.map((ev) => (
                      <a
                        key={ev.id}
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block h-20 w-20 overflow-hidden rounded-lg border border-gray-200"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={ev.url} alt={ev.nombreArchivo ?? "Evidencia"} className="h-full w-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}