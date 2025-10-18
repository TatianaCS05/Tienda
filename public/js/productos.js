const form = document.getElementById("productoForm");
const tbody = document.querySelector("#tabla tbody");

async function cargarProductos() {
  const res = await fetch("/api/productos");
  const data = await res.json();
  const tabla = document.querySelector("#tabla tbody");
  tabla.innerHTML = "";

  data.productos.forEach((p) => {
    const foto = p.fotoUrl ? `<img src="${p.fotoUrl}" width="60">` : "Sin foto";

    const fila = `
      <tr>
        <td>${foto}</td>
        <td>${p.nombre}</td>
        <td><input type="number" id="precio-${p._id}" value="${p.precio}" disabled></td>
        <td><input type="number" id="stock-${p._id}" value="${p.stock}" disabled></td>
         <td><textarea id="descripcion-${p._id}" disabled>${p.descripcion || ""}</textarea></td>
        <td>
          <button class="editar" id="editar-${p._id}" onclick="editarProducto('${p._id}')">✏️</button>
          <button class="guardar" id="guardar-${p._id}" style="display:none;" onclick="guardarEdicion('${p._id}')">💾</button>
          <button class="eliminar" onclick="eliminarProducto('${p._id}')">🗑️</button>
        </td>
      </tr>
    `;
    tabla.innerHTML += fila;
  });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(form); // recoge todos los campos incluyendo la imagen

  await fetch("/api/productos", {
    method: "POST",
    body: formData
  });

  form.reset();
  cargarProductos();
});

async function eliminarProducto(id) {
  if (!confirm("¿Eliminar producto?")) return;
  await fetch("/api/productos/" + id, { method: "DELETE" });
  cargarProductos();
}

// Editar producto (precargar en formulario)
// --- Editar producto ---
function editarProducto(id) {
  document.getElementById(`precio-${id}`).disabled = false;
  document.getElementById(`stock-${id}`).disabled = false;
  document.getElementById(`descripcion-${id}`).disabled = false;

  document.getElementById(`editar-${id}`).style.display = "none";
  document.getElementById(`guardar-${id}`).style.display = "inline-block";
}

// --- Guardar cambios con validaciones ---
async function guardarEdicion(id) {
  const precioInput = document.getElementById(`precio-${id}`);
  const stockInput = document.getElementById(`stock-${id}`);
  const descripcionInput = document.getElementById(`descripcion-${id}`);

  if (!precioInput || !stockInput || !descripcionInput) {
    return alert("⚠️ Error interno: No se encontraron los campos del producto.");
  }

  const precio = precioInput.value.trim();
  const stock = stockInput.value.trim();
  const descripcion = descripcionInput.value.trim();

  // 🔎 Validaciones
  if (isNaN(precio) || parseFloat(precio) <= 0)
    return alert("⚠️ El precio debe ser un número mayor que 0.");
  if (isNaN(stock) || parseInt(stock) < 0)
    return alert("⚠️ El stock debe ser un número positivo.");
  if (descripcion.split(" ").length > 60)
    return alert("⚠️ La descripción no puede tener más de 60 palabras.");

  // --- Actualizar en el backend ---
  const res = await fetch(`/api/productos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ precio, stock, descripcion }),
  });

  const data = await res.json();
  if (data.ok) {
    alert("✅ Producto actualizado correctamente");
    cargarProductos();
  } else {
    alert("❌ Error al actualizar el producto: " + data.error);
  }
}

cargarProductos();

const fileInput = document.getElementById("foto");
const fileName = document.getElementById("file-name");

if (fileInput && fileName) {
  fileInput.addEventListener("change", () => {
    if (fileInput.files.length > 0) {
      fileName.textContent = fileInput.files[0].name;
      fileName.style.color = "#444"; // color más visible cuando hay archivo
    } else {
      fileName.textContent = "Ningún archivo seleccionado";
      fileName.style.color = "#888";
    }
  });
}
