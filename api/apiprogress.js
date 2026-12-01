const TURSO_URL = "libsql://ll89-ll89.aws-ap-northeast-1.turso.io"; // Tu URL real
const TOKEN = "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTYxNjI3NDYsImlkIjoiMDFhMjMzYTQtMDAwMS03MDNiLTlkZTYtZWQ1MDc4YWY3NTVjIiwia2lkIjoibjNKTF9GWnlJd3hwS1VwZ3lIS3ZndXNva3hTZjh1QUxNMmlRYTBEaE1MMCIsInJpZCI6ImIwOTJkNTQzLTVkYTMtNDE1Mi1iMTg1LTE5NDExMWIxZDQ5OCJ9.z9wol3B_es4JxGNKgBsCnTmV2MRg2oGu4Yc0cb4sisbedcVLRt3WUIf5Oop4MDtwhyom-niZZ_u67pzHXUjXDQ"; // ⚠️ VISIBLE PARA TODOS

async function cargarProgresoUsuarios() {
  const respuesta = await fetch(TURSO_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [
        { 
          type: "execute", 
          stmt: { sql: "SELECT * FROM progreso_usuarios" } 
        },
        { type: "close" },
      ],
    }),
  });

  const datos = await respuesta.json();
  console.log(datos); // Aquí tendrías el progreso de todos
  return datos;
}
