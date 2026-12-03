"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, AlertTriangle } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { SelectPersonalizado } from "@/components/shared/SelectPersonalizado";
import { SelectorFecha } from "@/components/shared/SelectorFecha";
import { SelectorInmueble } from "@/components/shared/SelectorInmueble";

interface FormContrato {
  inmuebleId: string;
  tipo: string;
  arrendatario: string;
  montoRenta: string;
  fechaInicio: string;
  fechaFin: string;
  notas: string;
}

const formInicial: FormContrato = {
  inmuebleId: "",
  tipo: "",
  arrendatario: "",
  montoRenta: "",
  fechaInicio: "",
  fechaFin: "",
  notas: "",
};

const OPCIONES_TIPO = ["ARRENDAMIENTO", "COMODATO"];
const ETIQUETAS_TIPO: Record<string, string> = {
  ARRENDAMIENTO: "Arrendamiento",
  COMODATO: "Comodato",
};

function fechaParaInput(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function NuevoContratoForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idEdicion = searchParams.get("id");
  const esEdicion = Boolean(idEdicion);

  const [form, setForm] = useState<FormContrato>(formInicial);
  const [cargando, setCargando] = useState(esEdicion);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!idEdicion) return;
    let activo = true;
    fetch(`/api/contratos/${idEdicion}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("No se pudo cargar el contrato");
        return res.json();
      })
      .then((c) => {
        if (!activo) return;
        setForm({
          inmuebleId: c.inmuebleId ?? "",
          tipo: c.tipo ?? "",
          arrendatario: c.arrendatario ?? "",
          montoRenta: c.montoRenta != null ? String(c.montoRenta) : "",
          fechaInicio: fechaParaInput(c.fechaInicio),
          fechaFin: fechaParaInput(c.fechaFin),
          notas: c.notas ?? "",
        });
      })
      .catch((err: Error) => {
        if (activo) setError(err.message ?? "No se pudo cargar el contrato");
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [idEdicion]);

  function actualizar<K extends keyof FormContrato>(campo: K, valor: string) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function onGuardar() {
    if (!form.inmuebleId || !form.tipo) {
      setError("Selecciona un inmueble y el tipo de contrato.");
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const res = await fetch(esEdicion ? `/api/contratos/${idEdicion}` : "/api/contratos", {
        method: esEdicion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("No se pudo guardar el contrato");
      router.push("/juridico-regularizacion");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al guardar");
    } finally {
      setGuardando(false);
    }
  }

  async function onEliminar() {
    if (!idEdicion) return;
    if (!window.confirm("¿Eliminar este contrato? No se podrá deshacer desde la pantalla.")) return;

    setGuardando(true);
    setError(null);
    try {
      const res = await fetch(`/api/contratos/${idEdicion}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar el contrato");
      router.push("/juridico-regularizacion");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al eliminar");
      setGuardando(false);
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F3F3F3" }}>
      <Header title={esEdicion ? "Editar contrato" : "Nuevo contrato"} />

      <main className="px-4 py-6 sm:px-8 sm:py-8 lg:px-[10mm] lg:py-[10mm]">
        <a
          href="/juridico-regularizacion"
          className="mb-4 inline-flex items-center gap-1 text-sm font-semibold"
          style={{ color: "#7B2645" }}
        >
          <ChevronLeft className="h-4 w-4" />
          Volver a Jurídico y regularización
        </a>

        <h2 className="mb-6 text-xl font-extrabold text-gray-900">
          {esEdicion ? "Editar contrato" : "Nuevo contrato"}
        </h2>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {cargando ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-400">
            Cargando contrato…
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              <SelectorInmueble
                value={form.inmuebleId}
                onChange={(id) => actualizar("inmuebleId", id)}
                requerido
              />

              <div>
                <label className="mb-1.5 block text-sm text-gray-700">
                  Tipo de contrato<span className="ml-0.5 text-red-500">*</span>
                </label>
                <SelectPersonalizado
                  value={form.tipo ? ETIQUETAS_TIPO[form.tipo] : ""}
                  onChange={(etiqueta) => {
                    const valor = Object.entries(ETIQUETAS_TIPO).find(([, v]) => v === etiqueta)?.[0] ?? "";
                    actualizar("tipo", valor);
                  }}
                  placeholder="Selecciona..."
                  opciones={OPCIONES_TIPO.map((t) => ETIQUETAS_TIPO[t])}
                  variante="filtro"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-gray-700">Arrendatario / Comodatario</label>
                <input
                  type="text"
                  value={form.arrendatario}
                  onChange={(e) => actualizar("arrendatario", e.target.value)}
                  placeholder="Nombre o razón social"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-gray-700">Monto de la renta (MXN/mes)</label>
                <input
                  type="number"
                  value={form.montoRenta}
                  onChange={(e) => actualizar("montoRenta", e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-gray-700">Fecha de inicio</label>
                <SelectorFecha value={form.fechaInicio} onChange={(v) => actualizar("fechaInicio", v)} />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-gray-700">Fecha de fin</label>
                <SelectorFecha value={form.fechaFin} onChange={(v) => actualizar("fechaFin", v)} />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm text-gray-700">Notas</label>
                <textarea
                  value={form.notas}
                  onChange={(e) => actualizar("notas", e.target.value)}
                  rows={3}
                  placeholder="Observaciones adicionales..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-gray-400"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {esEdicion && (
            <button
              type="button"
              disabled={guardando || cargando}
              onClick={onEliminar}
              className="mr-auto px-5 py-2.5 text-sm font-semibold text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Eliminar contrato
            </button>
          )}
          <a href="/juridico-regularizacion" className="px-5 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700">
            Cancelar
          </a>
          <button
            type="button"
            disabled={guardando || cargando}
            onClick={onGuardar}
            className="rounded-full px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            style={{ backgroundColor: "#7B2645" }}
          >
            {guardando ? "Guardando…" : esEdicion ? "Guardar cambios" : "Guardar contrato"}
          </button>
        </div>
      </main>
    </div>
  );
}

export default function NuevoContrato() {
  return (
    <Suspense fallback={null}>
      <NuevoContratoForm />
    </Suspense>
  );
}
