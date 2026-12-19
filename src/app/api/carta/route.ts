import { NextResponse } from "next/server";
import { guardarCartaEnBuzon, listarCartasBuzon } from "@/lib/buzon";
import {
  generarRespuesta,
  MAX_CARTA_LENGTH,
  MAX_CIUDAD_LENGTH,
  MAX_NOMBRE_LENGTH,
  type CartaRegistrada,
  type RespuestaSanta,
} from "@/lib/santa";

export const dynamic = "force-dynamic";

const MAX_RECENT_LETTERS = 20;

export async function GET() {
  try {
    const cartas = await listarCartasBuzon(MAX_RECENT_LETTERS);
    return NextResponse.json({ cartas }, { status: 200 });
  } catch (error) {
    console.error("Error al leer cartas desde Firestore:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cartas del buzón." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser JSON válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Faltan los datos de la carta." },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const nombre = typeof raw.nombre === "string" ? raw.nombre.trim() : "";
  const ciudad = typeof raw.ciudad === "string" ? raw.ciudad.trim() : "";
  const carta = typeof raw.carta === "string" ? raw.carta.trim() : "";

  const fieldErrors: Partial<Record<"nombre" | "ciudad" | "carta", string>> = {};

  if (!nombre) {
    fieldErrors.nombre = "Por favor escribe tu nombre.";
  } else if (nombre.length > MAX_NOMBRE_LENGTH) {
    fieldErrors.nombre = `Tu nombre no puede superar los ${MAX_NOMBRE_LENGTH} caracteres.`;
  }

  if (!ciudad) {
    fieldErrors.ciudad = "Por favor indica tu ciudad.";
  } else if (ciudad.length > MAX_CIUDAD_LENGTH) {
    fieldErrors.ciudad = `Tu ciudad no puede superar los ${MAX_CIUDAD_LENGTH} caracteres.`;
  }

  if (!carta) {
    fieldErrors.carta = "Escribe un mensaje para Santa antes de enviarlo.";
  } else if (carta.length > MAX_CARTA_LENGTH) {
    fieldErrors.carta = `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage =
      fieldErrors.nombre ??
      fieldErrors.ciudad ??
      fieldErrors.carta ??
      "Revisa los campos de tu carta.";
    return NextResponse.json(
      { error: firstMessage, fieldErrors },
      { status: 400 }
    );
  }

  let respuesta: RespuestaSanta;

  try {
    respuesta = await generarRespuesta({ nombre, ciudad, carta });
  } catch (error) {
    console.error("Error al generar la respuesta de Santa:", error);
    return NextResponse.json(
      {
        error:
          "Los elfos están alimentando a los renos en este momento. Intenta enviar tu carta de nuevo en unos segundos.",
      },
      { status: 500 }
    );
  }

  const nuevaCarta: CartaRegistrada = {
    id: crypto.randomUUID(),
    nombre,
    ciudad,
    carta,
    creadaEn: new Date().toISOString(),
    respuesta,
  };

  let persistidoEnFirestore = true;
  let cartas: CartaRegistrada[] = [nuevaCarta];

  try {
    await guardarCartaEnBuzon(nuevaCarta);
    cartas = await listarCartasBuzon(MAX_RECENT_LETTERS);
  } catch (error) {
    persistidoEnFirestore = false;
    console.error("Error al guardar/leer en Firestore (se devuelve respuesta igual):", error);
  }

  return NextResponse.json(
    {
      carta: nuevaCarta,
      cartas,
      persistidoEnFirestore,
    },
    { status: 201 }
  );
}