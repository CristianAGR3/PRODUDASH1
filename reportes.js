(() => {
  const byId = id => document.getElementById(id);
  const today = () => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const part = type => parts.find(item => item.type === type).value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  };
  const dateAt = value => new Date(`${value}T12:00:00Z`);
  const iso = date => date.toISOString().slice(0, 10);
  const shift = (value, days) => { const date = dateAt(value); date.setUTCDate(date.getUTCDate() + days); return iso(date); };
  const displayDate = value => value ? new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(dateAt(value)) : "—";
  const anchor = byId("reportAnchor"), from = byId("reportFrom"), to = byId("reportTo"), period = byId("reportPeriod");
  anchor.value = today();
  from.value = today();
  to.value = today();
  let currentReport = null;

  function range() {
    const value = anchor.value || today();
    if (period.value === "custom") return [from.value, to.value];
    if (period.value === "monthly") {
      const start = value.slice(0, 7) + "-01";
      const next = dateAt(start); next.setUTCMonth(next.getUTCMonth() + 1);
      return [start, shift(iso(next), -1)];
    }
    const day = dateAt(value).getUTCDay();
    const start = shift(value, -((day + 6) % 7));
    return [start, shift(start, 5)];
  }
  function category(order) {
    const status = orderModel.status(order);
    return status === "Entregado a cliente" ? "delivered" : status === "Terminado" ? "finished" : "pending";
  }
  function modality(order) {
    const value = normalize(`${order.delivery_method || ""} ${order.movement || ""}`);
    if (value.includes("cliente recoge") || value.trim() === "cr") return "pickup";
    if (value.includes("envio")) return "shipping";
    return "other";
  }
  function operator(order) {
    const name = String(order.operator || order.cutter || "").trim();
    return isUnassignedCutter(name) ? "Sin asignar" : name;
  }
  function summarize(orders) {
    const result = { total: orders.length, pending: 0, finished: 0, delivered: 0, pickup: 0, shipping: 0, other: 0 };
    orders.forEach(order => { result[category(order)]++; result[modality(order)]++; });
    return result;
  }
  function grouped(orders) {
    const groups = new Map();
    orders.forEach(order => { const name = operator(order), key = normalize(name); if (!groups.has(key)) groups.set(key, { name, orders: [] }); groups.get(key).orders.push(order); });
    return [...groups.values()].map(group => ({ name: group.name, ...summarize(group.orders) })).sort((a, b) => a.name.localeCompare(b.name, "es-MX"));
  }
  function renderBars() {
    const groups = grouped(state.dataset.orders), max = Math.max(1, ...groups.map(g => g.total));
    byId("productionBars").innerHTML = groups.map(g => `<div class="production-row"><div class="production-label"><strong>${escapeHtml(g.name)}</strong><span>${g.total} pedidos</span></div><div class="production-track" role="img" aria-label="${g.pending} pendientes, ${g.finished} terminados, ${g.delivered} entregados"><i class="report-pending" style="width:${100*g.pending/max}%"></i><i class="report-finished" style="width:${100*g.finished/max}%"></i><i class="report-delivered" style="width:${100*g.delivered/max}%"></i></div><small>${g.pending} pendientes · ${g.finished} terminados · ${g.delivered} entregados</small></div>`).join("") || '<p class="empty-state">No hay pedidos para mostrar.</p>';
  }
  function renderReport() {
    const custom = period.value === "custom";
    byId("reportAnchorLabel").hidden = custom;
    byId("reportFromLabel").hidden = !custom;
    byId("reportToLabel").hidden = !custom;
    const [start, end] = range();
    const valid = start && end && start <= end;
    const orders = valid ? state.dataset.orders.filter(order => { const date = orderDate(order); return date && date >= start && date <= end; }) : [];
    const totals = summarize(orders), groups = grouped(orders);
    currentReport = { start, end, totals, groups, valid };
    byId("reportRange").textContent = valid ? `${displayDate(start)} al ${displayDate(end)} · ${totals.total} pedidos registrados` : "Selecciona un rango de fechas válido.";
    byId("reportDownload").disabled = !valid; byId("reportPdf").disabled = !valid;
    byId("reportSummary").innerHTML = [["Total", totals.total], ["Pendientes", totals.pending], ["Terminados", totals.finished], ["Entregados", totals.delivered]].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("");
    const percent = value => totals.total ? Math.round(100 * value / totals.total) : 0;
    const shipping = totals.total ? 100 * totals.shipping / totals.total : 0;
    const pickup = totals.total ? 100 * totals.pickup / totals.total : 0;
    byId("reportDelivery").innerHTML = `<div class="report-pie" role="img" aria-label="Envío ${percent(totals.shipping)}%, cliente recoge ${percent(totals.pickup)}%" style="background:conic-gradient(#3478c8 0 ${shipping}%, #3f7f63 ${shipping}% ${shipping+pickup}%, #a7a4ae ${shipping+pickup}% 100%)"></div><div class="report-pie-legend"><div><i class="report-shipping"></i><strong>Envío</strong><span>${totals.shipping} · ${percent(totals.shipping)}%</span></div><div><i class="report-pickup"></i><strong>Cliente recoge</strong><span>${totals.pickup} · ${percent(totals.pickup)}%</span></div>${totals.other ? `<div><i class="report-other"></i><strong>Sin modalidad</strong><span>${totals.other} · ${percent(totals.other)}%</span></div>` : ""}</div>`;
    byId("reportOperators").innerHTML = groups.map(g => `<tr><td>${escapeHtml(g.name)}</td><td>${g.total}</td><td>${g.pending}</td><td>${g.finished}</td><td>${g.delivered}</td><td>${g.shipping}</td><td>${g.pickup}</td></tr>`).join("") || '<tr><td colspan="7" class="empty-state">No hay pedidos en el periodo.</td></tr>';
  }
  function download() {
    if (!currentReport?.valid) return;
    const { start, end, totals, groups } = currentReport;
    const rows = [["Periodo", start, end], ["Total", totals.total], ["Envío", totals.shipping], ["Cliente recoge", totals.pickup], ["Sin modalidad", totals.other], [], ["Operador", "Total", "Pendientes", "Terminados", "Entregados", "Envío", "Cliente recoge"], ...groups.map(g => [g.name, g.total, g.pending, g.finished, g.delivered, g.shipping, g.pickup])];
    const csv = "\uFEFF" + rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `reporte_${start}_${end}.csv`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  [period, anchor, from, to].forEach(input => input.addEventListener("change", renderReport));
  byId("reportDownload").addEventListener("click", download);
  byId("reportPdf").addEventListener("click", () => {
    if (!currentReport?.valid) return;
    try { window.createReportPdf(currentReport); }
    catch (error) { showMessage("error", "No se pudo generar el PDF. Recarga el Dashboard e intenta de nuevo."); }
  });
  document.addEventListener("dashboard:render", () => { renderBars(); renderReport(); });
  renderBars(); renderReport();
})();
