document.getElementById("btnPDF").addEventListener("click", async () => {
  try {
    const res = await fetch("/api/reporte");

    if (!res.ok) throw new Error("Error al generar PDF");

    // Convertir respuesta a blob (binario PDF)
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);

    // Abrir el PDF en una nueva pestaña
    window.open(url, "_blank");
  } catch (err) {
    alert("❌ No se pudo generar el PDF: " + err.message);
  }
});
