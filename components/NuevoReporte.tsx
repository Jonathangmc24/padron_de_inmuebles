"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, AlertTriangle, ImagePlus, X } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SelectPersonalizado } from "@/components/shared/SelectPersonalizado";
import { SelectorInmueble } from "@/components/shared/SelectorInmueble";

const MAX_FOTOS = 5;
const MAX_MB = 5;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

const OPCIONES_CATEGORIA = ["ELECTRICA", "ESTRUCTURAL", "AGUA_DRENAJE", "RED_TELECOM", "OTRO"];
const ETIQUETAS_CATEGORIA: Record<string, string> = {
  ELECTRICA: "Eléctrica",
  ESTRUCTURAL: "Estructural",
  AGUA_DRENAJE: "Agua y drenaje",
  RED_TELECOM: "Red y telecomunicaciones",
  OTRO: "Otro",
};

// Sube las fotos directo al bucket con URL firmadas (no pasan por el servidor)
// y regresa las claves para guardarlas con el reporte.
async function subirFotos(fotos: File[]): Promise<{ clave: string; nombreArchivo: string }[]> {
  if (fotos.length === 0) return [];

  const res = await fetch("/api/reportes/subidas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ archivos: fotos.map((f) => ({ nombre: f.name, tipo: f.type, tamano: f.size })) }),
  });
  const cuerpo = await res.json().catch(() => null);
  if (!res.ok) throw new Error(cuerpo?.message ?? "No se pudo preparar la subida de fotos");

  const subidas: { clave: string; url: string }[] = cuerpo.subidas;
  await Promise.all(
    subidas.map(async ({ url }, i) => {
      const subida = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": fotos[i].type },
        body: fotos[i],
      }).catch(() => null);
      if (!subida?.ok) throw new Error(`No se pudo subir "${fotos[i].name}"`);
    })
  );

  return subidas.map(({ clave }, i) => ({ clave, nombreArchivo: fotos[i].name }));
}

interface FormReporte {
  inmuebleId: string;
  categoria: string;
  titulo: string;
  descripcion: string;
}

const formInicial: FormReporte = {
  inmuebleId: "",
  categoria: "",
  titulo: "",
  descripcion: "",
};

export default function NuevoReporte() {
  const [form, setForm] = useState<FormReporte>(formInicial);
  const [fotos, setFotos] = useState<File[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputFotos = useRef<HTMLInputElement>(null);

  // Vistas previas de las fotos elegidas (se liberan al cambiar la lista)
  const previews = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => {
    return () => previews.forEach((u) => URL.revokeObjectURL(u));
  }, [previews]);

  // Si llega ?gbi=... (desde el expediente), preselecciona ese inmueble
  useEffect(() => {
    const gbi = new URLSearchParams(window.location.search).get("gbi");
    if (!gbi) return;
    fetch("/api/inmuebles/lista")
      .then((res) => res.json())
      .then((lista: { id: string; etiqueta: string }[]) => {
        const encontrado = lista.find((o) => o.etiqueta.startsWith(`${gbi} - `));
        if (encontrado) setForm((prev) => ({ ...prev, inmuebleId: encontrado.id }));
      })
      .catch(() => {});
  }, []);

  function actualizar<K extends keyof FormReporte>(campo: K, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  function onElegirFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const nuevas = Array.from(e.target.files ?? []);
    e.target.value = ""; // permite volver a elegir el mismo archivo

    const validas: File[] = [];
    for (const f of nuevas) {
      if (!TIPOS_PERMITIDOS.includes(f.type)) {
        setError(`"${f.name}": solo se permiten imágenes JPG, PNG o WEBP.`);
        return;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        setError(`"${f.name}": pesa más de ${MAX_MB} MB.`);
        return;
      }
      validas.push(f);
    }

    if (fotos.length + validas.length > MAX_FOTOS) {
      setError(`Máximo ${MAX_FOTOS} fotos por reporte.`);
      return;
    }
    setError(null);
    setFotos((prev) => [...prev, ...validas]);
  }

  function quitarFoto(indice: number) {
    setFotos((prev) => prev.filter((_, i) => i !== indice));
  }

  async function onGuardar() {
    if (!form.inmuebleId || !form.categoria || !form.titulo.trim() || !form.descripcion.trim()) {
      setError("Completa inmueble, categoría, título y descripción — son obligatorios.");
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const evidencias = await subirFotos(fotos);

      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inmuebleId: form.inmuebleId,
          categoria: form.categoria,
          titulo: form.titulo.trim(),
          descripcion: form.descripcion.trim(),
          evidencias,
        }),
      });
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => null);
        throw new Error(cuerpo?.message ?? "No se pudo guardar el reporte");
      }
      window.location.href = "/reportes";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al guardar");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Header title="Nuevo reporte de incidencia" />

      <main className="px-4 py-6 sm:px-8 sm:py-8 lg:px-[10mm] lg:py-[10mm]">
        <a
          href="/reportes"
          className="mb-4 inline-flex items-center gap-1 text-sm font-semibold"
          style={{ color: "#7B2645" }}
        >
          <ChevronLeft className="h-4 w-4" />
          Volver a Reportes
        </a>

        <h2 className="mb-6 text-xl font-extrabold text-gray-900">Nuevo reporte de incidencia</h2>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <SelectorInmueble
              value={form.inmuebleId}
              onChange={(id) => actualizar("inmuebleId", id)}
              requerido
            />

            <div>
              <label className="mb-1.5 block text-sm text-gray-700">
                Categoría<span className="ml-0.5 text-red-500">*</span>
              </label>
              <SelectPersonalizado
                value={form.categoria ? ETIQUETAS_CATEGORIA[form.categoria] : ""}
                onChange={(etiqueta) => {
                  const valor = Object.entries(ETIQUETAS_CATEGORIA).find(([, v]) => v === etiqueta)?.[0] ?? "";
                  actualizar("categoria", valor);
                }}
                placeholder="Selecciona..."
                opciones={OPCIONES_CATEGORIA.map((c) => ETIQUETAS_CATEGORIA[c])}
                variante="filtro"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-gray-700">
                Título<span className="ml-0.5 text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.titulo}
                onChange={(e) => actualizar("titulo", e.target.value)}
                placeholder="Ej. Se fue la luz en el edificio"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-gray-700">
                Descripción<span className="ml-0.5 text-red-500">*</span>
              </label>
              <textarea
                value={form.descripcion}
                onChange={(e) => actualizar("descripcion", e.target.value)}
                rows={4}
                placeholder="Qué pasó, dónde exactamente dentro del inmueble, desde cuándo, etc."
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-gray-700">
                Evidencia fotográfica{" "}
                <span className="text-gray-400">
                  (hasta {MAX_FOTOS} fotos, {MAX_MB} MB cada una)
                </span>
              </label>

              <input
                ref={inputFotos}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={onElegirFotos}
                className="hidden"
              />

              <div className="flex flex-wrap gap-3">
                {previews.map((src, i) => (
                  <div key={src} className="relative h-24 w-24 overflow-hidden rounded-lg border border-gray-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Evidencia ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => quitarFoto(i)}
                      aria-label="Quitar foto"
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {fotos.length < MAX_FOTOS && (
                  <button
                    type="button"
                    onClick={() => inputFotos.current?.click()}
                    className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-gray-400 hover:text-gray-700"
                  >
                    <ImagePlus className="h-5 w-5" />
                    Agregar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <a href="/reportes" className="px-5 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700">
            Cancelar
          </a>
          <button
            type="button"
            disabled={guardando}
            onClick={onGuardar}
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            style={{ backgroundColor: "#7B2645" }}
          >
            {guardando ? "Enviando…" : "Enviar reporte"}
          </button>
        </div>
      </main>
    </div>
  );
}