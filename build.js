/* Excel workbook -> dashboard data (runs in the admin's browser; the workbook is never uploaded anywhere). */
(function (root) {
  const REQUIRED = ['Stock', 'ERDA', 'RDSS', 'DEFINE ITEM'];
  const num = v => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
  const norm = s => String(s).replace(/\s+/g, ' ').trim().toLowerCase();
  function buildData(XLSX, buf) {
    const wb = XLSX.read(buf, { type: (typeof Buffer !== 'undefined' && Buffer.isBuffer(buf)) ? 'buffer' : 'array' });
    const miss = REQUIRED.filter(s => !wb.SheetNames.includes(s));
    if (miss.length) throw new Error('Missing sheet(s): ' + miss.join(', '));
    // always read from cell A1 (some sheets start at column B) so column positions are stable
    const rows = n => { const ws = wb.Sheets[n], rg = XLSX.utils.decode_range(ws['!ref'] || 'A1'); rg.s.r = 0; rg.s.c = 0;
      return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, range: XLSX.utils.encode_range(rg) }); };
    const di = rows('DEFINE ITEM'), hd = di[0].map(x => String(x || '').trim());
    const ci = n => { const i = hd.indexOf(n); if (i < 0) throw new Error("DEFINE ITEM lacks column '" + n + "'"); return i; };
    const gI = ci('Group'), nI = ci('Item Name (Data Sheet)'), uI = ci('Unit'), cI = hd.indexOf('One Month Consumption');
    const items = [], units = [], cons = [];
    let groups = {};
    di.slice(1).filter(r => r[nI] != null && String(r[nI]).trim() !== '').forEach((r, i) => {
      items.push(String(r[nI]).trim()); units.push(String(r[uI] ?? '').trim()); cons.push(cI < 0 ? 0 : num(r[cI]));
      const g = String(r[gI] ?? '').trim(); (groups[g] = groups[g] || []).push(i);
    });
    const out = { groups, items, units, cons, src: {} }, n = items.length, warnings = [];
    if (cI < 0) warnings.push("DEFINE ITEM has no 'One Month Consumption' column - low-stock highlighting is off.");
    for (const s of ['Stock', 'ERDA', 'RDSS']) {
      const r = rows(s);
      if ((r[0] || []).length < 4 + n) throw new Error(`Sheet '${s}' has ${(r[0] || []).length - 4} item columns, expected ${n}`);
      const d = [];
      r.slice(2).forEach(x => {
        if (x[0] == null || String(x[0]).includes('Total')) return;
        const row = [String(x[0]).replace(' Circle', ''), String(x[2] ?? '').split(/\s+/).join(' ')];
        for (let j = 0; j < n; j++) row.push(num(x[4 + j]));
        d.push(row);
      });
      if (!d.length) throw new Error(`Sheet '${s}' has no data rows`);
      out.src[s] = d;
    }
    // ---- item order / names / groups as per the "Corp" sheet ----
    let label = 'Stock updated ' + new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    if (wb.SheetNames.includes('Corp')) {
      const cp = rows('Corp'), g = (r, c) => { const v = (cp[r] || [])[c]; return v === undefined ? null : v; };
      const isNa = v => v == null || v === '';
      const blocks = [];
      const ncol = Math.max(...cp.map(r => r.length));
      if (cp.some(r => r.some(v => typeof v === 'string' && v.trim() === 'Item Name'))) {
        // layout: groups stacked in column triples (name, unit, qty); a title row is followed by an 'Item Name' header row
        for (let c0 = 0; c0 + 2 < ncol; c0 += 4) {
          let cur = null;
          for (let r = 0; r < cp.length; r++) {
            const nm = g(r, c0), u = g(r, c0 + 1);
            if (isNa(nm)) continue;
            const t = String(nm).trim();
            if (t === 'Item Name') continue;
            if (isNa(u)) { if (String(g(r + 1, c0) ?? '').trim() === 'Item Name') { cur = [t, []]; blocks.push(cur); } continue; }
            if (cur) cur[1].push(t);
          }
        }
      } else {
        // older layout: title row has no value, item rows have a value
        for (const c0 of [1, 4, 7, 10]) {
          let cur = null;
          for (let r = 2; r < cp.length; r++) {
            const nm = g(r, c0), v = g(r, c0 + 1);
            if (isNa(nm)) continue;
            if (isNa(v)) { cur = [String(nm).trim(), []]; blocks.push(cur); }
            else if (cur) cur[1].push(String(nm).trim());
          }
        }
      }
      const idx = {}; items.forEach((nm, i) => { idx[norm(nm)] = i; });
      const ng = {}, seen = new Set(), unknown = [];
      for (const [title, names] of blocks) {
        const key = title.replace(/\s*\(.*\)\s*$/, '').trim(); ng[key] = [];
        for (const nm of names) {
          const i = idx[norm(nm)];
          if (i === undefined) { unknown.push(nm); continue; }
          ng[key].push(i); if (!seen.has(i)) { seen.add(i); items[i] = nm; }
        }
      }
      if (unknown.length) warnings.push('Corp sheet items not found in DEFINE ITEM (skipped): ' + unknown.join(', '));
      if (Object.keys(ng).length) groups = ng;
      for (let r = 0; r < cp.length; r++) { const t = g(r, 17); if (typeof t === 'string' && t.includes('As on')) { label = 'Stock as on ' + t.replace(/^[*\s]+|[*\s]+$/g, '').replace('As on:', '').trim(); break; } }
    } else warnings.push("No 'Corp' sheet found - items are shown in DEFINE ITEM order.");
    const all = []; Object.values(groups).forEach(gr => gr.forEach(i => { if (!all.includes(i)) all.push(i); }));
    out.groups = { 'All Items': all, ...groups }; out.items = items;
    return { data: out, label, warnings };
  }
  const api = { buildData };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StockBuild = api;
})(typeof window !== 'undefined' ? window : globalThis);
