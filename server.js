require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nano = require("nano");
const path = require("path");
const fs = require("fs");            
const PDFDocument = require("pdfkit");  

const app = express();
const PORT = process.env.PORT || 3000;
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// --- Conexión a CouchDB ---
const couch = nano(process.env.COUCHDB_URL);
const dbName = process.env.COUCHDB_DB;

let db;

(async () => {
  try {
    const dbList = await couch.db.list();
    if (!dbList.includes(dbName)) {
      await couch.db.create(dbName);
      console.log(`✅ Base de datos '${dbName}' creada`);
    }
    db = couch.db.use(dbName);
    console.log(`📁 Conectado a CouchDB: ${dbName}`);

    // ✅ Importar rutas solo cuando DB esté lista
    const productosRoutes = require("./routes/productos")(db);
    app.use("/api/productos", productosRoutes); // ← no cambies esto



  } catch (err) {
    console.error(" Error al conectar a CouchDB:", err.message);
  }
})();

  // --- Generar reporte PDF ---
app.get("/api/reporte", async (_req, res) => {
  try {
    const result = await db.list({ include_docs: true });
    const productos = result.rows.map((r) => r.doc);

    res.setHeader("Content-Type", "application/pdf");

    const PDFDocument = require("pdfkit");
    const doc = new PDFDocument({ margin: 50 });
    const tempDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

    doc.pipe(res);

    // === ENCABEZADO ===
    doc
      .fillColor("#1E3A8A")
      .fontSize(26)
      .text("REPORTE DE INVENTARIO", { align: "center" });
    doc
      .moveTo(50, 90)
      .lineTo(550, 90)
      .stroke("#1E3A8A");
    doc.moveDown(2);

    // === TABLA DE PRODUCTOS ===
    for (const p of productos) {
      const startY = doc.y;

      // Marco de producto
      doc
        .rect(45, startY, 520, 130)
        .stroke("#CCCCCC");

      doc
        .fontSize(14)
        .fillColor("#1E3A8A")
        .text(`Nombre:`, 60, startY + 15);
      doc
        .fontSize(14)
        .fillColor("black")
        .text(p.nombre || "N/A", 140, startY + 15);

      doc
        .fontSize(12)
        .fillColor("#1E3A8A")
        .text(`Precio:`, 60, startY + 40);
      doc
        .fillColor("black")
        .text(`$${p.precio}`, 140, startY + 40);

      doc
        .fillColor("#1E3A8A")
        .text(`Stock:`, 60, startY + 60);
      doc
        .fillColor("black")
        .text(`${p.stock}`, 140, startY + 60);

      doc
        .fillColor("#1E3A8A")
        .text(`Descripción:`, 60, startY + 80);
      doc
        .fillColor("black")
        .text(p.descripcion || "N/A", 150, startY + 80, {
          width: 220,
        });

      // Imagen del producto (si existe)
      if (p._attachments && p._attachments.foto) {
        try {
          const imageBuffer = await db.attachment.get(p._id, "foto");
          const tempPath = path.join(tempDir, `temp_${p._id}.jpg`);
          fs.writeFileSync(tempPath, imageBuffer);
          doc.image(tempPath, 400, startY + 15, { fit: [120, 120] });
          fs.unlinkSync(tempPath);
        } catch {
          doc
            .fontSize(10)
            .fillColor("red")
            .text("(Imagen no disponible)", 400, startY + 70);
        }
      } else {
        doc
          .fontSize(10)
          .fillColor("gray")
          .text("(Sin imagen adjunta)", 400, startY + 70);
      }

      doc.moveDown(9);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke("#CCCCCC");
      doc.moveDown(1);
    }

    // === PIE DE PÁGINA ===
    const fecha = new Date().toLocaleString("es-CO", {
      dateStyle: "full",
      timeStyle: "short",
    });
    doc
      .fontSize(10)
      .fillColor("gray")
      .text(`Generado el ${fecha}`, 50, 760, { align: "right" });

    doc.end();
  } catch (err) {
    console.error("Error al generar reporte:", err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});
// --- Servidor ---
app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});

