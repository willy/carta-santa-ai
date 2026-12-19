"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Feather,
  Inbox,
  Mail,
  Send,
  Sparkles,
  Stamp,
} from "lucide-react";
import {
  MAX_CARTA_LENGTH,
  MAX_CIUDAD_LENGTH,
  MAX_NOMBRE_LENGTH,
  type CartaRegistrada,
} from "@/lib/santa";

type TabActiva = "postal" | "recientes";

interface SugerenciaRapida {
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: SugerenciaRapida[] = [
  {
    etiqueta: "Deseo para mi familia",
    texto:
      "Querido Santa, este año quiero agradecer por mi familia y pedir salud, paz y muchos momentos felices juntos alrededor de la mesa esta Navidad.",
  },
  {
    etiqueta: "Un regalo en el trineo",
    texto:
      "Hola Santa, me he esforzado mucho durante todo el año. Si queda un pequeño espacio en tu trineo, me haría mucha ilusión recibir un libro de aventuras.",
  },
  {
    etiqueta: "Saludo a Rodolfo y los elfos",
    texto:
      "Querido Santa, escribo para saludarte desde mi ciudad, enviar un abrazo a los elfos del taller y desearle a Rodolfo un cielo despejado en Nochebuena.",
  },
  {
    etiqueta: "Gratitud de fin de año",
    texto:
      "Gracias, Santa, por un año lleno de aprendizajes y buenos amigos. Deseo que la magia de estas fiestas llegue con alegría a todos los hogares.",
  },
];

function formatearFechaHora(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function SelloPostal({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden border border-[#D8CEBE] bg-[#F3EDE2] shadow-xs ${
        compact ? "h-24 w-32 rounded-md" : "aspect-[4/3] w-full max-w-[260px] rounded-lg"
      }`}
    >
      {!imgError ? (
        <img
          src="/images/santa-postcard-vignette.jpg"
          alt="Ilustración postal navideña de la oficina de correos del Polo Norte"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F7F1E5] to-[#EAE0CF] p-3 text-center">
          <Stamp className="h-6 w-6 text-[#9F1239]" aria-hidden="true" />
          <span className="font-serif text-xs font-semibold text-[#1C1917]">
            Polo Norte
          </span>
        </div>
      )}
    </div>
  );
}

export default function CorrespondenciaSantaPage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");
  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);

  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"nombre" | "ciudad" | "carta", string>>
  >({});
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<CartaRegistrada | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaRegistrada[]>([]);

  const nombreInputRef = useRef<HTMLInputElement>(null);
  const cartaTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelado = false;

    async function cargarCartas() {
      try {
        const res = await fetch("/api/carta", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("No se pudo abrir el buzón de cartas.");
        }
        const data = (await res.json()) as { cartas?: CartaRegistrada[] };
        if (!cancelado && Array.isArray(data.cartas)) {
          setCartasRecientes(data.cartas);
        }
      } catch {
        if (!cancelado) {
          setErrorRecientes(
            "No pudimos cargar las cartas recientes en este momento."
          );
        }
      } finally {
        if (!cancelado) {
          setCargandoRecientes(false);
        }
      }
    }

    cargarCartas();
    return () => {
      cancelado = true;
    };
  }, []);

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  function aplicarSugerencia(texto: string) {
    setCarta(texto.slice(0, MAX_CARTA_LENGTH));
    setFieldErrors((prev) => ({ ...prev, carta: undefined }));
    setErrorFormulario(null);
    cartaTextareaRef.current?.focus();
  }

  function validarCliente(): boolean {
    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();
    const errores: Partial<Record<"nombre" | "ciudad" | "carta", string>> = {};

    if (!nombreLimpio) {
      errores.nombre = "Por favor escribe tu nombre.";
    }
    if (!ciudadLimpia) {
      errores.ciudad = "Por favor indica tu ciudad.";
    }
    if (!cartaLimpia) {
      errores.carta = "Escribe un mensaje para Santa antes de enviarlo.";
    } else if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      errores.carta = `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`;
    }

    setFieldErrors(errores);
    if (Object.keys(errores).length > 0) {
      setErrorFormulario(
        errores.nombre ?? errores.ciudad ?? errores.carta ?? null
      );
      return false;
    }

    setErrorFormulario(null);
    return true;
  }

  async function manejarEnvio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;
    if (!validarCliente()) return;

    setEnviando(true);
    setTabActiva("postal");
    setErrorFormulario(null);

    const inicio = Date.now();

    try {
      const response = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre.trim(),
          ciudad: ciudad.trim(),
          carta: carta.trim(),
        }),
      });

      const data = (await response.json()) as {
        carta?: CartaRegistrada;
        cartas?: CartaRegistrada[];
        error?: string;
        fieldErrors?: Partial<Record<"nombre" | "ciudad" | "carta", string>>;
      };

      const transcurrido = Date.now() - inicio;
      if (transcurrido < 700) {
        await new Promise((resolve) => setTimeout(resolve, 700 - transcurrido));
      }

      if (!response.ok || !data.carta) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setErrorFormulario(
          data.error ?? "No se pudo entregar tu carta. Inténtalo de nuevo."
        );
        return;
      }

      setPostalActual(data.carta);
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      } else {
        setCartasRecientes((prev) => [data.carta!, ...prev]);
      }

      setNombre("");
      setCiudad("");
      setCarta("");
      setFieldErrors({});
      setErrorRecientes(null);
    } catch {
      setErrorFormulario(
        "Ocurrió un problema de conexión con el Polo Norte. Intenta enviar tu carta nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  function prepararNuevaCarta() {
    setTabActiva("postal");
    nombreInputRef.current?.focus();
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917]">
      <header className="border-b border-[#E5DCCD] bg-[#FFFDF9]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
          <span className="font-serif text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 sm:text-xl">
            La Correspondencia de Santa
          </span>
          <div className="hidden items-center gap-2 text-xs font-medium tracking-wide text-[#57534E] sm:flex whitespace-nowrap shrink-0">
            <span>Oficina Postal del Polo Norte</span>
            <span aria-hidden="true">·</span>
            <span>Edición Navideña</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#14532D]">
            Servicio Postal Invernal
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-tight text-[#1C1917] text-balance sm:text-4xl">
            Envía tu carta al Polo Norte y recibe una postal de Santa
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#57534E]">
            Redacta tus buenos deseos, cuéntale a Santa cómo estuvo tu año y
            descubre su respuesta escrita especialmente para ti y tu ciudad.
          </p>
        </section>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <section
            aria-labelledby="titulo-formulario"
            className="flex flex-col rounded-2xl border border-[#E5DCCD] bg-[#FFFDF9] p-6 shadow-xs sm:p-8 lg:col-span-5"
          >
            <div className="border-b border-[#EFE8DC] pb-4">
              <div className="flex items-center gap-2 text-[#9F1239]">
                <Feather className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2
                  id="titulo-formulario"
                  className="font-serif text-xl font-semibold text-[#1C1917]"
                >
                  Tu carta para Santa
                </h2>
              </div>
              <p className="mt-1 text-sm text-[#57534E]">
                Completa los tres campos para despacharla con los elfos.
              </p>
            </div>

            <form
              onSubmit={manejarEnvio}
              noValidate
              className="mt-6 flex flex-1 flex-col gap-5"
            >
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#1C1917]"
                >
                  Tu nombre
                </label>
                <input
                  ref={nombreInputRef}
                  id="nombre"
                  name="nombre"
                  type="text"
                  autoComplete="given-name"
                  maxLength={MAX_NOMBRE_LENGTH}
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    if (fieldErrors.nombre) {
                      setFieldErrors((prev) => ({ ...prev, nombre: undefined }));
                    }
                  }}
                  placeholder="Ej. Sofía Mendoza"
                  aria-invalid={Boolean(fieldErrors.nombre)}
                  className="mt-1.5 block w-full rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-4 py-3 text-[15px] text-[#1C1917] placeholder:text-[#8A8178] transition-colors focus:border-[#9F1239] focus:bg-[#FFFDF9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/25"
                />
                {fieldErrors.nombre && (
                  <p className="mt-1.5 text-xs font-medium text-[#9F1239]">
                    {fieldErrors.nombre}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#1C1917]"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  autoComplete="address-level2"
                  maxLength={MAX_CIUDAD_LENGTH}
                  value={ciudad}
                  onChange={(e) => {
                    setCiudad(e.target.value);
                    if (fieldErrors.ciudad) {
                      setFieldErrors((prev) => ({ ...prev, ciudad: undefined }));
                    }
                  }}
                  placeholder="Ej. Madrid, Bogotá o Monterrey"
                  aria-invalid={Boolean(fieldErrors.ciudad)}
                  className="mt-1.5 block w-full rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-4 py-3 text-[15px] text-[#1C1917] placeholder:text-[#8A8178] transition-colors focus:border-[#9F1239] focus:bg-[#FFFDF9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/25"
                />
                {fieldErrors.ciudad && (
                  <p className="mt-1.5 text-xs font-medium text-[#9F1239]">
                    {fieldErrors.ciudad}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1C1917]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      caracteresRestantes <= 40
                        ? "text-[#9F1239]"
                        : "text-[#57534E]"
                    }`}
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>

                <textarea
                  ref={cartaTextareaRef}
                  id="carta"
                  name="carta"
                  rows={5}
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    if (fieldErrors.carta) {
                      setFieldErrors((prev) => ({ ...prev, carta: undefined }));
                    }
                  }}
                  placeholder="Escribe aquí tus deseos, agradecimientos o un saludo para el taller del Polo Norte..."
                  aria-invalid={Boolean(fieldErrors.carta)}
                  className="mt-1.5 block w-full resize-y rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-4 py-3 text-[15px] leading-relaxed text-[#1C1917] placeholder:text-[#8A8178] transition-colors focus:border-[#9F1239] focus:bg-[#FFFDF9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/25"
                />
                {fieldErrors.carta && (
                  <p className="mt-1.5 text-xs font-medium text-[#9F1239]">
                    {fieldErrors.carta}
                  </p>
                )}

                <div className="mt-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                    <Sparkles className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                    <span>Sugerencias rápidas</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                      <button
                        key={sugerencia.etiqueta}
                        type="button"
                        onClick={() => aplicarSugerencia(sugerencia.texto)}
                        className="min-h-[40px] rounded-lg border border-[#DED4C4] bg-[#F3EDE2] px-3 py-2 text-left text-xs font-medium text-[#1C1917] transition-colors hover:border-[#9F1239]/40 hover:bg-[#ECE3D3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30"
                      >
                        {sugerencia.etiqueta}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {errorFormulario && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#9F1239]/30 bg-[#9F1239]/5 px-4 py-3 text-sm text-[#881337]"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#9F1239]"
                    aria-hidden="true"
                  />
                  <span>{errorFormulario}</span>
                </div>
              )}

              <div className="mt-auto pt-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#9F1239] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#881337] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF9] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {enviando
                      ? "Enviando al Polo Norte..."
                      : "Enviar carta al Polo Norte"}
                  </span>
                </button>
              </div>
            </form>
          </section>

          <section
            aria-label="Buzón postal navideño"
            className="flex flex-col rounded-2xl border border-[#E5DCCD] bg-[#FFFDF9] p-6 shadow-xs sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE8DC] pb-4">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                  Buzón postal navideño
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Vistas del buzón"
                className="inline-flex rounded-xl border border-[#E5DCCD] bg-[#F3EDE2] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "postal"}
                  onClick={() => setTabActiva("postal")}
                  className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30 ${
                    tabActiva === "postal"
                      ? "bg-[#9F1239] text-white shadow-xs"
                      : "text-[#44403C] hover:text-[#1C1917]"
                  }`}
                >
                  Postal de Santa
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "recientes"}
                  onClick={() => setTabActiva("recientes")}
                  className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30 ${
                    tabActiva === "recientes"
                      ? "bg-[#9F1239] text-white shadow-xs"
                      : "text-[#44403C] hover:text-[#1C1917]"
                  }`}
                >
                  {cartasRecientes.length > 0
                    ? `Cartas recientes (${cartasRecientes.length})`
                    : "Cartas recientes"}
                </button>
              </div>
            </div>

            {tabActiva === "postal" && (
              <div className="mt-6 flex flex-1 flex-col">
                {enviando ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-6 py-14 text-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DCCD] bg-[#FFFDF9] text-[#9F1239] motion-safe:animate-bounce">
                      <Send className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="mt-5 font-serif text-xl font-semibold text-[#1C1917]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#57534E]">
                      El correo aéreo del Polo Norte está sellando tu sobre y
                      preparando la postal de respuesta.
                    </p>
                  </div>
                ) : postalActual ? (
                  <article className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#D8CEBE] bg-[#FCF9F2]">
                    <div className="airmail-edge h-2 w-full" aria-hidden="true" />

                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                      <div className="flex flex-col-reverse items-start justify-between gap-5 border-b border-[#E5DCCD] pb-5 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9F1239]">
                            {postalActual.respuesta.matasellos}
                          </p>
                          <h3 className="mt-2 font-serif text-2xl font-semibold italic text-[#1C1917]">
                            {postalActual.respuesta.saludo}
                          </h3>
                          <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                            Para {postalActual.nombre} · {postalActual.ciudad} ·{" "}
                            {formatearFechaHora(postalActual.creadaEn)}
                          </p>
                        </div>

                        <SelloPostal compact />
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
                        <div className="space-y-4 text-[15px] leading-relaxed text-[#292524] md:col-span-8">
                          {postalActual.respuesta.cuerpo
                            .split("\n\n")
                            .map((parrafo, idx) => (
                              <p key={idx}>{parrafo}</p>
                            ))}

                          <p className="pt-1 font-medium text-[#14532D]">
                            {postalActual.respuesta.despedida}
                          </p>

                          <p className="whitespace-pre-line font-serif text-lg font-semibold italic text-[#9F1239]">
                            {postalActual.respuesta.firma}
                          </p>
                        </div>

                        <aside className="flex flex-col justify-between border-t border-[#E5DCCD] pt-4 text-xs text-[#57534E] md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-5">
                          <div className="space-y-3">
                            <div>
                              <span className="block font-semibold uppercase tracking-wider text-[#1C1917]">
                                Destinatario
                              </span>
                              <span className="mt-0.5 block text-sm text-[#292524]">
                                {postalActual.nombre}
                              </span>
                              <span className="block text-xs text-[#57534E]">
                                {postalActual.ciudad}
                              </span>
                            </div>

                            <div className="border-t border-[#EFE8DC] pt-3">
                              <span className="block font-semibold uppercase tracking-wider text-[#1C1917]">
                                Tu carta recibida
                              </span>
                              <p className="mt-1 line-clamp-5 text-xs italic leading-relaxed text-[#57534E]">
                                &ldquo;{postalActual.carta}&rdquo;
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={prepararNuevaCarta}
                            className="mt-6 min-h-[40px] w-full rounded-lg border border-[#D8CEBE] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#9F1239] hover:text-[#9F1239] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30"
                          >
                            Escribir otra carta
                          </button>
                        </aside>
                      </div>
                    </div>

                    <div className="airmail-edge h-2 w-full" aria-hidden="true" />
                  </article>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#EAE1D2] bg-[#FAF7F2] px-6 py-10 text-center">
                    <SelloPostal />
                    <h3 className="mt-6 font-serif text-2xl font-semibold text-[#1C1917]">
                      Tu postal de Santa aparecerá aquí
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-[#57534E]">
                      Cuando envíes tu carta desde el formulario, los elfos la
                      llevarán al taller de Santa y recibirás una postal
                      navideña personalizada al instante.
                    </p>
                    <button
                      type="button"
                      onClick={() => nombreInputRef.current?.focus()}
                      className="mt-6 min-h-[42px] rounded-xl border border-[#D8CEBE] bg-[#FFFDF9] px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#9F1239] hover:text-[#9F1239] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30"
                    >
                      Comenzar a escribir
                    </button>
                  </div>
                )}
              </div>
            )}

            {tabActiva === "recientes" && (
              <div className="mt-6 flex flex-1 flex-col">
                {cargandoRecientes ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="h-24 animate-pulse rounded-xl bg-[#F3EDE2]"
                      />
                    ))}
                  </div>
                ) : errorRecientes ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#9F1239]/30 bg-[#9F1239]/5 px-4 py-4 text-sm text-[#881337]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorRecientes}</span>
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#EAE1D2] bg-[#FAF7F2] px-6 py-12 text-center">
                    <Inbox
                      className="h-8 w-8 text-[#14532D]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-4 font-serif text-xl font-semibold text-[#1C1917]">
                      El buzón aún está esperando la primera carta
                    </h3>
                    <p className="mt-2 max-w-sm text-sm text-[#57534E]">
                      Sé la primera persona en escribir al Polo Norte hoy y verás
                      tu correspondencia registrada aquí.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EFE8DC]">
                    {cartasRecientes.map((item) => (
                      <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E]">
                              <span className="text-sm font-semibold text-[#1C1917]">
                                {item.nombre}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.ciudad}</span>
                              <span aria-hidden="true">·</span>
                              <time
                                dateTime={item.creadaEn}
                                className="tabular-nums"
                              >
                                {formatearFechaHora(item.creadaEn)}
                              </time>
                            </div>
                            <p className="mt-2 text-sm leading-relaxed text-[#292524]">
                              &ldquo;{item.carta}&rdquo;
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setPostalActual(item);
                              setTabActiva("postal");
                            }}
                            className="min-h-[40px] shrink-0 self-start rounded-lg border border-[#DED4C4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#9F1239] transition-colors hover:border-[#9F1239] hover:bg-[#9F1239]/5 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30"
                          >
                            Ver postal
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}