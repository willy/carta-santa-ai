import { Firestore } from "@google-cloud/firestore";
import type { CartaRegistrada } from "@/lib/santa";

const COLECCION_CARTAS = "cartas_santa";

let dbInstance: Firestore | null = null;

function obtenerFirestore(): Firestore {
  if (dbInstance) {
    return dbInstance;
  }

  const projectId = process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) {
    throw new Error("Falta la variable de entorno GOOGLE_CLOUD_PROJECT.");
  }

  dbInstance = new Firestore({ projectId });
  return dbInstance;
}

export async function guardarCartaEnBuzon(carta: CartaRegistrada): Promise<void> {
  const db = obtenerFirestore();

  const documento: CartaRegistrada = {
    id: carta.id,
    nombre: carta.nombre,
    ciudad: carta.ciudad,
    carta: carta.carta,
    creadaEn: carta.creadaEn,
    respuesta: {
      saludo: carta.respuesta.saludo,
      cuerpo: carta.respuesta.cuerpo,
      despedida: carta.respuesta.despedida,
      firma: carta.respuesta.firma,
      matasellos: carta.respuesta.matasellos,
      plantillaId: carta.respuesta.plantillaId,
    },
  };

  await db.collection(COLECCION_CARTAS).doc(carta.id).set(documento);
}

export async function listarCartasBuzon(limite = 20): Promise<CartaRegistrada[]> {
  const db = obtenerFirestore();

  const snapshot = await db
    .collection(COLECCION_CARTAS)
    .orderBy("creadaEn", "desc")
    .limit(limite)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data() as CartaRegistrada;
    return {
      id: data.id ?? doc.id,
      nombre: data.nombre,
      ciudad: data.ciudad,
      carta: data.carta,
      creadaEn: data.creadaEn,
      respuesta: {
        saludo: data.respuesta.saludo,
        cuerpo: data.respuesta.cuerpo,
        despedida: data.respuesta.despedida,
        firma: data.respuesta.firma,
        matasellos: data.respuesta.matasellos,
        plantillaId: data.respuesta.plantillaId,
      },
    };
  });
}