const TURSO_URL = "libsql://ll89-ll89.aws-ap-northeast-1.turso.io"; // Tu URL real
const TOKEN = "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTYxNjI3NDYsImlkIjoiMDFhMjMzYTQtMDAwMS03MDNiLTlkZTYtZWQ1MDc4YWY3NTVjIiwia2lkIjoibjNKTF9GWnlJd3hwS1VwZ3lIS3ZndXNva3hTZjh1QUxNMmlRYTBEaE1MMCIsInJpZCI6ImIwOTJkNTQzLTVkYTMtNDE1Mi1iMTg1LTE5NDExMWIxZDQ5OCJ9.z9wol3B_es4JxGNKgBsCnTmV2MRg2oGu4Yc0cb4sisbedcVLRt3WUIf5Oop4MDtwhyom-niZZ_u67pzHXUjXDQ"; // ⚠️ VISIBLE PARA TODOS

============================================
// ESTADO DE SESIÓN (se guarda en localStorage)
// ============================================
let usuarioActual = null;

function restaurarSesion() {
  const id = localStorage.getItem("usuarioId");
  const nombre = localStorage.getItem("usuarioNombre");
  const esAdmin = localStorage.getItem("esAdmin") === "true";
  if (id) {
    usuarioActual = { id: Number(id), username: nombre, is_admin: esAdmin };
  }
}

// ============================================
// HELPER: ejecutar SQL contra Turso
// ============================================
async function ejecutarSQL(sql, args = []) {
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
          stmt: {
            sql: sql,
            args: args.map(v => ({ type: "text", value: String(v) })),
          },
        },
        { type: "close" },
      ],
    }),
  });

  const datos = await respuesta.json();
  const result = datos.results?.[0]?.response?.result;
  return result || { rows: [], affected_row_count: 0 };
}

// ============================================
// 1. LOGIN: guarda la identidad en la sesión
// ============================================
async function iniciarSesion(username, password) {
  const resultado = await ejecutarSQL(
    "SELECT id, username, is_admin FROM users WHERE username = ? AND password = ?",
    [username, password]
  );

  if (resultado.rows.length === 0) {
    alert("Usuario o contraseña incorrectos");
    return false;
  }

  const [id, nombre, esAdmin] = resultado.rows[0];
  usuarioActual = {
    id: Number(id),
    username: nombre,
    is_admin: Number(esAdmin) === 1,
  };

  localStorage.setItem("usuarioId", usuarioActual.id);
  localStorage.setItem("usuarioNombre", usuarioActual.username);
  localStorage.setItem("esAdmin", usuarioActual.is_admin);

  alert(`Bienvenido, ${usuarioActual.username}`);
  return true;
}

function cerrarSesion() {
  usuarioActual = null;
  localStorage.removeItem("usuarioId");
  localStorage.removeItem("usuarioNombre");
  localStorage.removeItem("esAdmin");
  location.reload();
}

// ============================================
// 2. CARGAR PROGRESO (aquí está la magia de la Opción 2)
// ============================================
async function cargarProgresoUsuarios() {
  if (!usuarioActual) {
    document.getElementById("resultado").innerHTML =
      "<p>Debes iniciar sesión.</p>";
    return;
  }

  let resultado;

  if (usuarioActual.is_admin) {
    // 🔑 ADMIN: ve TODOS los progresos (sin filtro por uid)
    resultado = await ejecutarSQL(
      `SELECT p.uid, u.username, p.ejercicio, p.completado, p.fecha
       FROM progress p
       JOIN users u ON p.uid = u.id
       ORDER BY u.username, p.fecha DESC`
    );
  } else {
    // 🔒 USUARIO NORMAL: SOLO ve su propio progreso
    // El uid viene de usuarioActual.id, NO del HTML
    resultado = await ejecutarSQL(
      `SELECT p.uid, u.username, p.ejercicio, p.completado, p.fecha
       FROM progress p
       JOIN users u ON p.uid = u.id
       WHERE p.uid = ?
       ORDER BY p.fecha DESC`,
      [usuarioActual.id]
    );
  }

  renderizarProgreso(resultado.rows);
}

// ============================================
// 3. GUARDAR PROGRESO (filtrado por uid del que escribe)
// ============================================
async function guardarProgreso(ejercicio, completado) {
  if (!usuarioActual) {
    alert("Debes iniciar sesión primero");
    return;
  }

  // El uid SIEMPRE es el del usuario logueado, nunca uno que venga del formulario
  const resultado = await ejecutarSQL(
    `INSERT INTO progress (uid, ejercicio, completado, fecha)
     VALUES (?, ?, ?, ?)`,
    [
      usuarioActual.id,
      ejercicio,
      completado ? 1 : 0,
      new Date().toISOString(),
    ]
  );

  if (resultado.affected_row_count > 0) {
    alert("Progreso guardado");
    cargarProgresoUsuarios();
  } else {
    alert("Error al guardar");
  }
}

// ============================================
// 4. RENDER: muestra la tabla en pantalla
// ============================================
function renderizarProgreso(filas) {
  const contenedor = document.getElementById("resultado");

  if (!filas || filas.length === 0) {
    contenedor.innerHTML = "<p>No hay progreso registrado aún.</p>";
    return;
  }

  let html = "<table><thead><tr>" +
    "<th>Usuario</th><th>Ejercicio</th><th>Completado</th><th>Fecha</th>" +
    "</tr></thead><tbody>";

  for (const [uid, username, ejercicio, completado, fecha] of filas) {
    html += `<tr>
      <td>${username}</td>
      <td>${ejercicio}</td>
      <td>${completado ? "✅" : "❌"}</td>
      <td>${new Date(fecha).toLocaleString()}</td>
    </tr>`;
  }

  html += "</tbody></table>";
  contenedor.innerHTML = html;
}

// ============================================
// 5. AL CARGAR LA PÁGINA: restaurar sesión y cargar
// ============================================
document.addEventListener("DOMContentLoaded", () => {
  restaurarSesion();
  if (usuarioActual) {
    cargarProgresoUsuarios();
  } else {
    document.getElementById("resultado").innerHTML =
      "<p>Inicia sesión para ver tu progreso.</p>";
  }
});
// Ocultar SIEMPRE al inicio
document.getElementById('admin-panel').style.display = 'none';

// Solo mostrar si el rol es admin (verificado del token)
if (this.isAdmin()) {
  document.getElementById('admin-panel').style.display = 'block';
}
const API_BASE = 'libsql://ll89-ll89.aws-ap-northeast-1.turso.io';
const sf = new Worker('engine/stockfish-XX-lite-single.js');
sf.onmessage = e => {
  const m = /^bestmove (\S+)/.exec(e.data);
  if (m) /* jugar m[1] en el tablero */;
};
sf.postMessage('uci');
// al tocarle al rival:
sf.postMessage('position fen ' + chess.fen());
sf.postMessage('go movetime 300');
