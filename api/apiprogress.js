// api/progreso.js (Función Serverless en Vercel)
export default async function handler(req, res) {
  const TURSO_URL = "https://[tu-base].turso.io/v2/pipeline"; // Tu URL real
  const TOKEN = process.env.TURSO_AUTH_TOKEN; // El token guardado en Vercel

  // Ejemplo: leer el progreso de todos los usuarios (para el admin)
  const consulta = "SELECT * FROM progreso_usuarios";

  const respuesta = await fetch(TURSO_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [{ type: "execute", stmt: { sql: consulta } }],
    }),
  });

  const datos = await respuesta.json();
  res.status(200).json(datos); // Devuelve los datos a tu HTML
}
