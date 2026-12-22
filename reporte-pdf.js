window.createReportPdf = function ({ start, end, totals, groups }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const ink = [16, 37, 56], muted = [91, 108, 123], blue = [52, 120, 200], green = [63, 127, 99], gray = [167, 164, 174];
  const percent = value => totals.total ? Math.round(100 * value / totals.total) : 0;
  const dateLabel = value => value.split("-").reverse().join("/");
  const text = (value, x, y, size = 10, color = ink, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size); doc.setTextColor(...color); doc.text(Array.isArray(value) ? value : String(value), x, y);
  };
  doc.setProperties({ title: "Reporte de pedidos", subject: "Producción y entregas", creator: "Resguardo de Pedidos" });
  doc.setFillColor(10, 38, 61); doc.rect(0, 0, 210, 35, "F");
  text("RESGUARDO DE PEDIDOS", 15, 14, 11, [143, 209, 79], true);
  text("Reporte general", 15, 25, 21, [255, 255, 255], true);
  text("Periodo: " + dateLabel(start) + " al " + dateLabel(end), 15, 44, 11, muted);
  text("Resumen de pedidos", 15, 57, 14, ink, true);
  const metrics = [["Total", totals.total], ["Pendientes", totals.pending], ["Terminados", totals.finished], ["Entregados", totals.delivered]];
  metrics.forEach(([label, value], i) => {
    const x = 15 + i * 45;
    doc.setFillColor(243, 247, 248); doc.roundedRect(x, 62, 42, 20, 2, 2, "F");
    text(label, x + 3, 69, 9, muted); text(value, x + 3, 78, 15, ink, true);
  });
  text("Modalidad de entrega", 15, 96, 14, ink, true);
  const slices = [["Envío", totals.shipping, blue], ["Cliente recoge", totals.pickup, green], ["Sin modalidad", totals.other, gray]];
  const cx = 36, cy = 120, radius = 17;
  let angle = -Math.PI / 2;
  if (!totals.total) { doc.setFillColor(...gray); doc.circle(cx, cy, radius, "F"); }
  slices.forEach(([label, count, color], index) => {
    if (count && totals.total) {
      const endAngle = angle + 2 * Math.PI * count / totals.total;
      const steps = Math.max(2, Math.ceil((endAngle - angle) * 16));
      const points = [[radius * Math.cos(angle), radius * Math.sin(angle)]];
      let lastX = points[0][0], lastY = points[0][1];
      for (let i = 1; i <= steps; i++) {
        const a = angle + (endAngle - angle) * i / steps;
        const x = radius * Math.cos(a), y = radius * Math.sin(a);
        points.push([x - lastX, y - lastY]); lastX = x; lastY = y;
      }
      points.push([-lastX, -lastY]);
      doc.setFillColor(...color); doc.lines(points, cx, cy, [1, 1], "F", true);
      angle = endAngle;
    }
    if (index < 2 || count) {
      const y = 109 + index * 11;
      doc.setFillColor(...color); doc.rect(65, y - 4, 5, 5, "F");
      text(label, 74, y, 10); text(count + " (" + percent(count) + "%)", 133, y, 10, muted);
    }
  });
  let y = 150;
  const columns = [15, 80, 97, 119, 141, 163, 183];
  function tableHeader() {
    doc.setFillColor(10, 38, 61); doc.rect(15, y, 180, 9, "F");
    ["Operador", "Total", "Pend.", "Term.", "Entr.", "Envío", "Recoge"].forEach((v, i) => text(v, columns[i] + 1, y + 6, 8, [255,255,255], true));
    y += 9;
  }
  text("Pedidos por operador", 15, y, 14, ink, true); y += 5; tableHeader();
  if (!groups.length) { text("No hay pedidos en el periodo.", 16, y + 7, 10, muted); y += 10; }
  groups.forEach((g, index) => {
    const lines = doc.splitTextToSize(g.name, 60);
    const height = Math.max(9, lines.length * 4 + 4);
    if (y + height > 278) { doc.addPage(); y = 18; text("Pedidos por operador", 15, y, 14, ink, true); y += 5; tableHeader(); }
    if (index % 2 === 0) { doc.setFillColor(243, 247, 248); doc.rect(15, y, 180, height, "F"); }
    text(lines, columns[0] + 1, y + 6, 9);
    [g.total, g.pending, g.finished, g.delivered, g.shipping, g.pickup].forEach((v, i) => text(v, columns[i + 1] + 1, y + 6, 9));
    y += height;
  });
  const count = doc.getNumberOfPages();
  for (let i = 1; i <= count; i++) {
    doc.setPage(i); doc.setDrawColor(223, 231, 236); doc.line(15, 283, 195, 283);
    text("Resguardo de Pedidos", 15, 290, 8, muted); text("Página " + i + " de " + count, 165, 290, 8, muted);
  }
  doc.save("reporte_" + start + "_" + end + ".pdf");
};