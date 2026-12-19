# SPEC.md — La Correspondencia de Santa

## 1. Descripción general
**La Correspondencia de Santa** es una aplicación web interactiva construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, diseñada para ejecutarse en contenedor sobre **Google Cloud Run**. Permite a los usuarios escribir y enviar cartas al Polo Norte, recibir una postal navideña personalizada generada en el servidor y consultar las cartas recientes recibidas en el buzón.

---

## 2. Arquitectura y pila tecnológica
- **Frontend y Backend unificados**: Next.js 16 (App Router) con React 19 y TypeScript (sin servidor Flask separado; la API REST vive en Route Handlers de Next.js).
- **Estilos**: Tailwind CSS v4 (`@tailwindcss/postcss`) con estética postal navideña cálida, tipografía editorial (`Playfair Display` + `Plus Jakarta Sans`) y contraste WCAG AA.
- **Almacenamiento**: Lista en memoria del servidor (`globalThis.__cartasSantaBuzon`, acotada a las últimas 30 cartas en orden cronológico inverso).
- **Motor de respuestas**: Función determinística/plantillas `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts`, desacoplada para poder reemplazarse en el futuro por una llamada a un modelo de IA.
- **Empaquetado y despliegue**: `output: "standalone"` en `next.config.ts` y `Dockerfile` multi-etapa escuchando en `0.0.0.0:8080`.

---

## 3. Requisitos funcionales

### 3.1 Interfaz principal (`src/app/page.tsx`)
- **Diseño en dos paneles** (lado a lado en escritorio, apilado en móvil):
  - **Panel izquierdo (Formulario de correspondencia)**:
    - Campo `Tu nombre` (requerido, máximo 80 caracteres).
    - Campo `Tu ciudad` (requerido, máximo 80 caracteres).
    - Campo `Tu carta para Santa` (requerido, máximo 500 caracteres con contador en tiempo real).
    - Botones/chips de sugerencias rápidas que rellenan texto editable en la carta.
    - Botón principal `"Enviar carta al Polo Norte"`.
  - **Panel derecho (Buzón postal navideño)** con dos pestañas:
    - **`Postal de Santa`**: muestra estado vacío inicial, estado de entrega `"Los elfos están entregando tu carta..."` durante el envío y la postal de respuesta con matasellos, sello ilustrado, saludo, cuerpo, despedida, firma y resumen de la carta enviada.
    - **`Cartas recientes`**: lista las cartas almacenadas en el servidor (`GET /api/carta`) y permite abrir cualquiera en la vista de postal.

### 3.2 API Backend (`src/app/api/carta/route.ts`)
- **`POST /api/carta`**
  - Cuerpo JSON: `{ "nombre": string, "ciudad": string, "carta": string }`.
  - Valida que ninguno de los 3 campos esté vacío tras `.trim()`, que `nombre` y `ciudad` no excedan 80 caracteres y que `carta` no exceda **500 caracteres**.
  - En error de validación retorna `400` con `{ error, fieldErrors }`.
  - Genera la respuesta con `generarRespuesta({ nombre, ciudad, carta })`, guarda el registro en memoria del servidor y responde `201` con `{ carta, cartas }`.
- **`GET /api/carta`**
  - Configurado con `dynamic = "force-dynamic"`.
  - Responde `200` con `{ cartas }` en orden del envío más reciente al más antiguo.

### 3.3 Generador de respuestas (`src/lib/santa.ts`)
- Exporta `generarRespuesta({ nombre, ciudad, carta })`.
- Selecciona una de 5 plantillas cálidas y festivas en español que:
  - Utilizan el `nombre` y la `ciudad` del remitente.
  - Mencionan a los elfos, a Rodolfo y al trineo.
  - Agradecen la carta recibida e incluyen un breve extracto de la misma.
- No realiza llamadas a modelos de IA todavía y mantiene una interfaz simple para sustituirse por una llamada asíncrona a IA en una etapa posterior.

---

## 4. Configuración para Google Cloud Run
- `next.config.ts`: `output: "standalone"`.
- `Dockerfile`:
  - Etapa `deps`: instala dependencias de Node.js.
  - Etapa `builder`: ejecuta `npm run build`.
  - Etapa `runner`: imagen mínima `node:22-alpine` con usuario `nextjs`, `HOSTNAME=0.0.0.0`, `PORT=8080` y arranque con `node server.js`.
- `.dockerignore` y `.gcloudignore`: excluyen `node_modules`, `.next`, `.git` y `.env*`.
- `.gitignore`: configuración estándar de Next.js excluyendo `.env*` (preservando `!.env.example`).