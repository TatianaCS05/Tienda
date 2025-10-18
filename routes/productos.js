const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

module.exports = function (db) {
  const router = express.Router();

  // --- Crear carpeta de uploads si no existe ---
  const uploadDir = path.join(__dirname, "../uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

  // --- Configuración de subida de imágenes ---
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) =>
      cb(null, Date.now() + path.extname(file.originalname)),
  });
  const upload = multer({ storage });

  // --- Crear producto ---
  router.post("/", upload.single("foto"), async (req, res) => {
    try {
      const { nombre, precio, descripcion, stock } = req.body;

      if (!nombre || !precio) {
        return res.status(400).json({ ok: false, error: "Faltan campos requeridos" });
      }

      // Crear documento del producto
      const nuevo = {
        nombre,
        precio: parseFloat(precio),
        descripcion,
        stock: parseInt(stock) || 0,
      };

      const result = await db.insert(nuevo);
      const productId = result.id;

      // Si se subió imagen, agregarla como adjunto
      if (req.file) {
        const imagePath = path.join(uploadDir, req.file.filename);
        const imageData = fs.readFileSync(imagePath);
        const imageType = req.file.mimetype;

        const doc = await db.get(productId);
        await db.attachment.insert(productId, "foto", imageData, imageType, { rev: doc._rev });

        fs.unlinkSync(imagePath); // borrar archivo temporal
      }

      res.json({ ok: true, message: "✅ Producto creado correctamente", id: productId });
    } catch (err) {
      console.error("❌ Error al crear producto:", err.message);
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // --- Listar productos ---
  router.get("/", async (_req, res) => {
    try {
      const result = await db.list({ include_docs: true });
      const productos = result.rows.map((r) => {
        const p = r.doc;
        if (p._attachments && p._attachments.foto) {
          p.fotoUrl = `/api/productos/${p._id}/foto`;
        }
        return p;
      });
      res.json({ ok: true, productos });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // --- Obtener imagen del producto ---
  router.get("/:id/foto", async (req, res) => {
    try {
      const { id } = req.params;
      const doc = await db.get(id);

      if (!doc._attachments || !doc._attachments.foto) {
        return res.status(404).json({ ok: false, error: "Imagen no encontrada" });
      }

      const imageData = await db.attachment.get(id, "foto");
      const contentType = doc._attachments.foto.content_type || "image/jpeg";

      res.setHeader("Content-Type", contentType);
      res.send(imageData);
    } catch (err) {
      console.error("❌ Error al obtener imagen:", err.message);
      res.status(404).json({ ok: false, error: err.message });
    }
  });

  // --- Actualizar producto ---
  router.put("/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const doc = await db.get(id);
      const actualizado = { ...doc, ...req.body };
      const result = await db.insert(actualizado);
      res.json({ ok: true, message: "Producto actualizado", result });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // --- Eliminar producto ---
  router.delete("/:id", async (req, res) => {
    try {
      const doc = await db.get(req.params.id);
      await db.destroy(doc._id, doc._rev);
      res.json({ ok: true, message: "Producto eliminado" });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });


  return router;
};
