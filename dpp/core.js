/* =========================================================
   DPP · Núcleo: utilidades, datos, cálculos, PDF
   ========================================================= */
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => (Number(n) || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const money0 = n => (Number(n) || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const fmt = (n, d = 0) => (Number(n) || 0).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => toISO(new Date());
const toISO = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return toISO(x); };
const daysSince = d => d ? Math.round((Date.parse(today() + 'T12:00:00Z') - Date.parse(String(d).slice(0, 10) + 'T12:00:00Z')) / 86400000) : null;
const fdate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/["”]/g, '"');
const clone = o => JSON.parse(JSON.stringify(o));
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const digits = s => String(s || '').replace(/\D/g, '');
const waPhone = t => { const d = digits(t); return d.length === 10 ? '52' + d : d; };
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const monthKey = d => String(d || '').slice(0, 7);

/* ---------- Base de datos local (+ sincronización opcional Supabase) ---------- */
const COLS = ['users', 'clients', 'quotes', 'products', 'rules', 'zones', 'vehicles', 'industries', 'settings', 'activity'];
const DB = {
  KEY: 'dpp_db_v1',
  data: null,
  supa: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { this.data = null; }
    if (!this.data || !this.data.products) { this.data = buildSeed(true); this.save(); }
    COLS.forEach(c => { if (!Array.isArray(this.data[c])) this.data[c] = []; });
    const oldIc = { '🧱': 'wall', '🪵': 'panel', '⬜': 'ceiling', '🔲': 'grid', '🏢': 'building', '📐': 'ruler' };
    this.data.rules.forEach(r => { if (oldIc[r.icono]) r.icono = oldIc[r.icono]; });
    const def = window.DPP_SEED.settings, s = this.data.settings[0];
    if (!s) this.data.settings.push(clone(def)); else Object.keys(def).forEach(k => { if (s[k] === undefined) s[k] = clone(def[k]); });
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); }
    catch (e) { toast('No hay espacio para guardar en este equipo', 'err'); }
  },
  all(col) { return this.data[col]; },
  get(col, id) { return this.data[col].find(x => x.id === id); },
  put(col, rec) {
    rec.updatedAt = Date.now();
    const arr = this.data[col], i = arr.findIndex(x => x.id === rec.id);
    if (i >= 0) arr[i] = rec; else arr.push(rec);
    this.save();
    this.remotePut(col, rec);
    return rec;
  },
  del(col, id) {
    this.data[col] = this.data[col].filter(x => x.id !== id);
    this.save();
    if (this.supa) this.supa.from('dpp_records').upsert({ col, id, data: {}, updated_at: Date.now(), deleted: true }).then(() => {});
  },
  get S() { return this.data.settings[0]; },
  saveSettings() { this.put('settings', this.data.settings[0]); },

  /* Supabase: tabla dpp_records(col, id, data jsonb, updated_at bigint, deleted bool) */
  connect() {
    const s = this.S;
    if (!s.supaUrl || !s.supaKey || !window.supabase) { this.supa = null; return false; }
    try { this.supa = window.supabase.createClient(s.supaUrl, s.supaKey); return true; }
    catch (e) { this.supa = null; return false; }
  },
  remotePut(col, rec) {
    if (!this.supa) return;
    this.supa.from('dpp_records').upsert({ col, id: rec.id, data: rec, updated_at: rec.updatedAt || Date.now(), deleted: false })
      .then(({ error }) => { if (error) console.warn('sync', error.message); });
  },
  async sync() {
    if (!this.supa && !this.connect()) return { ok: false, msg: 'Servidor no configurado' };
    const { data: rows, error } = await this.supa.from('dpp_records').select('*');
    if (error) return { ok: false, msg: error.message };
    const remote = {};
    rows.forEach(r => { remote[r.col + '|' + r.id] = r; });
    let bajados = 0, subidos = 0;
    rows.forEach(r => {
      if (!COLS.includes(r.col)) return;
      const arr = this.data[r.col], i = arr.findIndex(x => x.id === r.id);
      const local = i >= 0 ? arr[i] : null;
      if (r.deleted) { if (local && (local.updatedAt || 0) <= r.updated_at) { arr.splice(i, 1); bajados++; } return; }
      if (!local || (local.updatedAt || 0) < r.updated_at) { if (i >= 0) arr[i] = r.data; else arr.push(r.data); bajados++; }
    });
    const up = [];
    COLS.forEach(col => this.data[col].forEach(rec => {
      const r = remote[col + '|' + rec.id];
      if (!r || (rec.updatedAt || 0) > r.updated_at) up.push({ col, id: rec.id, data: rec, updated_at: rec.updatedAt || Date.now(), deleted: false });
    }));
    for (let i = 0; i < up.length; i += 200) {
      const { error: e2 } = await this.supa.from('dpp_records').upsert(up.slice(i, i + 200));
      if (e2) return { ok: false, msg: e2.message };
      subidos += Math.min(200, up.length - i);
    }
    this.save();
    return { ok: true, msg: `Sincronizado: ${bajados} recibidos, ${subidos} enviados` };
  }
};

/* ---------- Índices rápidos ---------- */
let _skuIdx = null, _hay = null;
function resetIdx() { _skuIdx = null; _hay = null; }
function bySku(sku) {
  if (!_skuIdx) { _skuIdx = {}; DB.all('products').forEach(p => { _skuIdx[p.sku] = p; }); }
  return _skuIdx[sku];
}
const SYN = { tablaroca: ['panel'], tabla: ['panel'], yeso: ['panel', 'yeso'], durock: ['permabase'], pija: ['tornillo'], pijas: ['tornillo'],
  redimix: ['ready mix'], readymix: ['ready mix'], compuesto: ['compuesto', 'ready mix', 'easy set'], pasta: ['ready mix', 'compuesto'],
  plafon: ['plafon'], plafones: ['plafon'], perfil: ['poste', 'canal', 'perfil', 'angulo', 'esquinero'], riel: ['canal'], canaleta: ['canaleta'],
  'tornillos': ['tornillo'], postes: ['poste'], canales: ['canal'], cinta: ['cinta'], lana: ['lana', 'aislamiento'], cemento: ['permabase', 'cemento'],
  verde: ['guard'], rh: ['guard'], fuego: ['fire'], humedad: ['guard', 'glass', 'exterior'] };
function haystack() {
  if (!_hay) _hay = DB.all('products').filter(p => p.activo !== false).map(p => ({ p, h: norm(`${p.sku} ${p.nombre} ${p.cat} ${p.marca}`) }));
  return _hay;
}
function searchProducts(q, limit = 12) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const pop = popularity();
  const res = [];
  for (const { p, h } of haystack()) {
    let ok = true, sc = 0;
    for (const t of toks) {
      const alts = [t].concat(SYN[t] || []);
      const hit = alts.find(a => h.includes(a));
      if (!hit) { ok = false; break; }
      if (norm(p.sku).startsWith(t)) sc += 5;
      if (norm(p.nombre).startsWith(hit)) sc += 3;
    }
    if (ok) res.push({ p, sc: sc + Math.min(10, (pop[p.id] || 0)) + (p.panelRey ? 1 : 0) });
  }
  return res.sort((a, b) => b.sc - a.sc).slice(0, limit).map(x => x.p);
}
let _pop = null, _popAt = 0;
function popularity() {
  if (_pop && Date.now() - _popAt < 30000) return _pop;
  _pop = {}; _popAt = Date.now();
  DB.all('quotes').forEach(q => (q.items || []).forEach(it => { _pop[it.pid] = (_pop[it.pid] || 0) + 1; }));
  return _pop;
}

/* ---------- Geografía ---------- */
function haversine(a1, o1, a2, o2) {
  const R = 6371, rad = Math.PI / 180;
  const dA = (a2 - a1) * rad, dO = (o2 - o1) * rad;
  const x = Math.sin(dA / 2) ** 2 + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dO / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function roadKm(a1, o1, a2, o2) { return haversine(a1, o1, a2, o2) * (Number(DB.S.factorCarretera) || 1.4); }
function kmFromBodega(c) {
  if (!c || c.lat == null) return 0;
  return roadKm(DB.S.bodegaLat, DB.S.bodegaLng, c.lat, c.lng);
}
function zoneFor(lat, lng) {
  let best = null, bd = 1e9;
  DB.all('zones').forEach(z => { const d = haversine(lat, lng, z.lat, z.lng); if (d < bd) { bd = d; best = z; } });
  return best;
}
const zoneName = id => (DB.get('zones', id) || {}).nombre || 'Sin zona';
const zoneColor = id => (DB.get('zones', id) || {}).color || '#888';
const userName = id => (DB.get('users', id) || {}).nombre || 'Sin asignar';
const clientName = id => { const c = DB.get('clients', id); return c ? (c.empresa || c.nombre) : 'Cliente eliminado'; };
const industryName = id => (DB.get('industries', id) || {}).nombre || '—';

/* ---------- Flete ---------- */
function calcFlete(pesoKg, km) {
  const S = DB.S;
  if (!pesoKg || pesoKg <= 0) return { costo: 0, vehiculo: '—', viajes: 0, km: r2(km) };
  let best = null;
  DB.all('vehicles').filter(v => v.activo !== false && v.capacidad > 0).forEach(v => {
    const viajes = Math.max(1, Math.ceil(pesoKg / v.capacidad));
    const costo = viajes * (Number(v.salida) + km * 2 * Number(v.costoKm)) + (Number(S.maniobraTon) || 0) * pesoKg / 1000;
    if (!best || costo < best.costo) best = { costo: r2(costo), vehiculo: v.nombre, vehiculoId: v.id, viajes, km: r2(km) };
  });
  return best || { costo: 0, vehiculo: '—', viajes: 0, km: r2(km) };
}

/* ---------- Totales de cotización ---------- */
function calcQuote(q) {
  const S = DB.S, c = DB.get('clients', q.clienteId);
  let sub = 0, costo = 0, peso = 0;
  (q.items || []).forEach(it => {
    const qty = Number(it.qty) || 0;
    sub += qty * (Number(it.precio) || 0);
    costo += qty * (Number(it.costo) || 0);
    peso += qty * (Number(it.peso) || 0);
  });
  const descuento = sub * (Number(q.descuento) || 0) / 100;
  const base = sub - descuento;
  const km = c ? kmFromBodega(c) : 0;
  const fl = calcFlete(peso, km);
  const f = q.flete || { modo: 'auto' };
  let cobrado;
  if (f.modo === 'manual') cobrado = Number(f.manual) || 0;
  else if (f.modo === 'gratis' || q.recoge) cobrado = 0;
  else cobrado = base >= (Number(S.fleteGratisDesde) || Infinity) ? 0 : fl.costo * (1 + (Number(S.margenFlete) || 0) / 100);
  if (!c) cobrado = 0;
  const costoFlete = q.recoge || !c ? 0 : fl.costo;
  const subtotal = base + cobrado;
  const iva = subtotal * (Number(S.iva) || 0) / 100;
  const utilidad = base - costo + cobrado - costoFlete;
  return {
    sub: r2(sub), descuento: r2(descuento), base: r2(base), peso: r2(peso), costo: r2(costo),
    flete: fl, fleteCobrado: r2(cobrado), costoFlete: r2(costoFlete), subtotal: r2(subtotal), iva: r2(iva), total: r2(subtotal + iva),
    utilidad: r2(utilidad), margen: subtotal > 0 ? utilidad / subtotal * 100 : 0
  };
}
function stampTotals(q) { const t = calcQuote(q); q.subtotal = t.subtotal; q.total = t.total; q.base = t.base; q.peso = t.peso; q.utilidad = t.utilidad; return q; }
const OPEN = ['Solicitada', 'Borrador', 'Enviada', 'Negociación'];
const isOpen = q => OPEN.includes(q.status);
function nextFolio() {
  const S = DB.S;
  let max = Number(S.folioSeq) || 0;
  DB.all('quotes').forEach(q => { const m = /(\d+)$/.exec(q.folio || ''); if (m) max = Math.max(max, Number(m[1])); });
  S.folioSeq = max + 1; DB.saveSettings();
  return 'DPP-' + String(max + 1).padStart(5, '0');
}
function followOverdue(q) { return isOpen(q) && q.seguimiento && q.seguimiento < today(); }
function expiresIn(q) { const v = Number(q.vigencia || DB.S.vigencia) || 15; return v - (daysSince(q.fechaEnvio || q.fecha) || 0); }

/* ---------- Score de clientes ---------- */
function clientStats(c, mine) {
  mine = mine || DB.all('quotes').filter(q => q.clienteId === c.id);
  const won = mine.filter(q => q.status === 'Ganada');
  const d12 = addDays(today(), -365), d6 = addDays(today(), -182);
  let v12 = 0, n12 = 0, v6 = 0, last = null, usado = 0;
  won.forEach(q => {
    const f = q.fechaCierre || q.fecha;
    if (f >= d12) { v12 += q.base || 0; n12++; }
    if (f >= d6) v6 += q.base || 0;
    if (!last || f > last) last = f;
    if (!q.pagada) usado += q.total || 0;
  });
  const abiertas = mine.filter(isOpen);
  return { v12, n12, v6, last, usado, abierto: abiertas.reduce((a, q) => a + (q.total || 0), 0), nAbiertas: abiertas.length, nWon: won.length };
}
function scoreClient(c, mine) {
  const S = DB.S, st = clientStats(c, mine);
  const ind = (DB.get('industries', c.industriaId) || { peso: 0.5 }).peso;
  const rec = daysSince(st.last);
  let pago = 8;
  if (st.nWon && c.diasCredito > 0 && c.diasPago != null && c.diasPago !== '') {
    const d = Number(c.diasPago) - Number(c.diasCredito);
    pago = d <= 0 ? 15 : d <= 10 ? 9 : d <= 30 ? 4 : 0;
  } else if (st.nWon && !c.diasCredito) pago = 12; // contado
  const parts = {
    'Compras 12 meses': Math.min(1, st.v12 / (Number(S.scoreVentaTope) || 500000)) * 30,
    'Frecuencia': Math.min(1, st.n12 / 12) * 15,
    'Compra reciente': rec == null ? 0 : rec <= 30 ? 10 : rec <= 90 ? 6 : rec <= 180 ? 3 : 0,
    'Potencial mensual': Math.min(1, (Number(c.potencial) || 0) / (Number(S.scorePotTope) || 200000)) * 15,
    'Industria': ind * 15,
    'Pago puntual': pago
  };
  const max = { 'Compras 12 meses': 30, 'Frecuencia': 15, 'Compra reciente': 10, 'Potencial mensual': 15, 'Industria': 15, 'Pago puntual': 15 };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  const tier = score >= 70 ? 'A' : score >= 45 ? 'B' : 'C';
  return { score, tier, parts, max, st, rec };
}
const TIER_TXT = { A: 'Cliente clave', B: 'En crecimiento', C: 'Ocasional' };
let _scoreCache = null, _scoreAt = 0;
function scores() {
  if (_scoreCache && Date.now() - _scoreAt < 3000) return _scoreCache;
  _scoreCache = {}; _scoreAt = Date.now();
  const by = {};
  DB.all('quotes').forEach(q => { (by[q.clienteId] = by[q.clienteId] || []).push(q); });
  DB.all('clients').forEach(c => { _scoreCache[c.id] = scoreClient(c, by[c.id] || []); });
  return _scoreCache;
}
function invalidate() { _scoreCache = null; _pop = null; }

/* ---------- Crédito sugerido ---------- */
function creditSuggest(c) {
  const sc = scoreClient(c), S = DB.S;
  const prom = sc.st.v6 / 6;
  const pot = (Number(c.potencial) || 0) * 0.4;
  const base = Math.max(prom, pot);
  const plazo = (Number(c.diasCredito) || 30) / 30;
  const mult = Number((S.tier || {})[sc.tier]) || 1;
  const pp = sc.parts['Pago puntual'];
  const penal = pp >= 15 ? 1 : pp >= 12 ? 0.9 : pp >= 9 ? 0.8 : pp >= 8 ? 0.7 : pp >= 4 ? 0.5 : 0.25;
  const antig = daysSince(c.alta) || 0;
  let sug = base * plazo * mult * penal;
  let tope = null;
  if (antig < 180) { tope = 50000; sug = Math.min(sug, tope); }
  sug = Math.round(sug / 5000) * 5000;
  return {
    sugerido: sug, prom, pot, base, plazo, mult, penal, tope, antig, tier: sc.tier,
    usado: sc.st.usado, limite: Number(c.creditoLimite) || 0, disponible: (Number(c.creditoLimite) || 0) - sc.st.usado
  };
}

/* ---------- Prioridad ---------- */
function quotePriority(q) {
  const sc = scores()[q.clienteId];
  let p = Math.log10(Math.max(10, q.total || 0)) * 10;
  if (q.seguimiento && q.seguimiento < today()) p += Math.min(40, (daysSince(q.seguimiento) || 0) * 6);
  if (q.status === 'Solicitada') p += 35;
  if (q.status === 'Negociación') p += 12;
  const ex = expiresIn(q);
  if (ex <= 3) p += 15;
  if (sc) p += sc.score * 0.4;
  return Math.round(p);
}
function autoAssign(zonaId) {
  const execs = DB.all('users').filter(u => u.rol === 'ejecutivo' && u.activo !== false);
  if (!execs.length) return null;
  const count = id => DB.all('clients').filter(c => c.ejecutivoId === id).length;
  let pool = execs.filter(u => (u.zonas || []).includes(zonaId));
  if (!pool.length) pool = execs;
  return pool.sort((a, b) => count(a.id) - count(b.id))[0].id;
}
function logActivity(tipo, texto, ref) {
  DB.put('activity', { id: uid('a'), fecha: new Date().toISOString(), tipo, texto, ref: ref || null, userId: (window.S && S.user) ? S.user.id : null });
}

/* ---------- Calculadora de materiales ---------- */
function calcMaterials(rule, m2, panelSku) {
  const out = [];
  const merma = 1 + (Number(rule.merma) || 0) / 100;
  (rule.items || []).forEach(it => {
    let p = bySku(it.tipo === 'panel' && panelSku ? panelSku : it.sku);
    if (!p) return;
    let base, expl;
    if (it.tipo === 'panel') {
      const cob = Number(p.m2) || 2.973;
      base = m2 * (Number(rule.caras) || 1) / cob;
      expl = `${fmt(m2, 2)} m² × ${rule.caras} cara(s) ÷ ${fmt(cob, 3)} m² por ${p.unidad}`;
    } else {
      base = m2 * (Number(it.factor) || 0);
      expl = `${fmt(it.factor, 3)} ${p.unidadBase || p.unidad}/m² × ${fmt(m2, 2)} m²`;
    }
    const conMerma = base * merma;
    const cont = Number(p.contenido) || 1;
    const venta = Math.ceil(conMerma / cont - 1e-9);
    out.push({ p, it, base, conMerma, venta, expl, importe: venta * (Number(p.precio) || 0) });
  });
  return out;
}

/* ---------- Rutas ---------- */
function optimizeRoute(stops) {
  // stops: [{lat,lng,...}] ; inicia y termina en la bodega
  const S = DB.S;
  const pts = [{ lat: S.bodegaLat, lng: S.bodegaLng, bodega: true }].concat(stops);
  const n = pts.length;
  const D = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => roadKm(pts[i].lat, pts[i].lng, pts[j].lat, pts[j].lng)));
  // vecino más cercano
  const tour = [0], used = new Set([0]);
  while (tour.length < n) {
    const last = tour[tour.length - 1];
    let best = -1, bd = Infinity;
    for (let j = 1; j < n; j++) if (!used.has(j) && D[last][j] < bd) { bd = D[last][j]; best = j; }
    tour.push(best); used.add(best);
  }
  tour.push(0);
  // 2-opt
  let improved = true, guard = 0;
  while (improved && guard++ < 200) {
    improved = false;
    for (let i = 1; i < tour.length - 2; i++) {
      for (let k = i + 1; k < tour.length - 1; k++) {
        const a = tour[i - 1], b = tour[i], c = tour[k], d = tour[k + 1];
        if (D[a][c] + D[b][d] < D[a][b] + D[c][d] - 1e-9) {
          tour.splice(i, k - i + 1, ...tour.slice(i, k + 1).reverse());
          improved = true;
        }
      }
    }
  }
  const legs = [];
  let total = 0;
  for (let i = 1; i < tour.length; i++) { const km = D[tour[i - 1]][tour[i]]; total += km; legs.push(km); }
  return { order: tour.slice(1, -1).map(i => pts[i]), legs, total, back: legs[legs.length - 1] };
}
function gmapsLinks(order) {
  const S = DB.S, o = `${S.bodegaLat},${S.bodegaLng}`;
  const pts = order.map(p => `${p.lat},${p.lng}`);
  const links = [];
  const CH = 9;
  for (let i = 0; i < pts.length; i += CH) {
    const chunk = pts.slice(i, i + CH);
    const origin = i === 0 ? o : pts[i - 1];
    const isLast = i + CH >= pts.length;
    const dest = isLast ? o : chunk[chunk.length - 1];
    const way = isLast ? chunk : chunk.slice(0, -1);
    links.push(`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${origin}&destination=${dest}${way.length ? '&waypoints=' + encodeURIComponent(way.join('|')) : ''}`);
  }
  return links;
}

/* ---------- Logos para PDF ---------- */
const LOGOS = {};
function loadLogo(key, url) {
  return fetch(url).then(r => r.blob()).then(b => new Promise(res => {
    const fr = new FileReader(); fr.onload = () => { LOGOS[key] = fr.result; res(); }; fr.readAsDataURL(b);
  })).catch(() => {});
}

/* ---------- PDF de cotización ---------- */
function makePDF(q) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const S = DB.S, c = DB.get('clients', q.clienteId) || {}, ex = DB.get('users', q.ejecutivoId) || {}, t = calcQuote(q);
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 14;
  const AZ = [10, 90, 156], OSC = [7, 63, 110];

  if (LOGOS.dpp) doc.addImage(LOGOS.dpp, 'PNG', M, 8, 34, 26.8);
  if (LOGOS.pr) doc.addImage(LOGOS.pr, 'PNG', W - M - 46, 10, 46, 7.6);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...OSC);
  doc.text(S.empresa || 'DPP', 54, 14, { maxWidth: 90 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(70);
  const info = [S.direccion, 'Tel. ' + (S.telefonos || ''), [S.web, S.email].filter(Boolean).join(' · '), S.rfc ? 'RFC ' + S.rfc : ''].filter(Boolean);
  doc.text(info, 54, 22);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...AZ);
  doc.text('COTIZACIÓN', W - M, 27, { align: 'right' });
  doc.setFontSize(10); doc.setTextColor(30);
  doc.text(q.folio || 'BORRADOR', W - M, 33, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  const vig = Number(q.vigencia || S.vigencia) || 15;
  doc.text(`Fecha: ${fdate(q.fecha || today())}   ·   Vigencia: ${vig} días`, W - M, 38, { align: 'right' });

  doc.setDrawColor(...AZ); doc.setLineWidth(0.8); doc.line(M, 42, W - M, 42);

  // Cliente / ejecutivo
  doc.setFillColor(232, 241, 250); doc.roundedRect(M, 45, W - 2 * M, 24, 2, 2, 'F');
  doc.setFontSize(8); doc.setTextColor(95); doc.text('CLIENTE', M + 4, 50); doc.text('ATIENDE', W / 2 + 10, 50);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(20);
  doc.text(String(c.empresa || c.nombre || '—'), M + 4, 55.5, { maxWidth: W / 2 - 10 });
  doc.text(String(ex.nombre || '—'), W / 2 + 10, 55.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  doc.text([c.empresa && c.nombre ? 'Atn. ' + c.nombre : '', [c.tel, c.email].filter(Boolean).join(' · '), c.direccion || zoneName(c.zonaId)].filter(Boolean), M + 4, 60.5, { maxWidth: W / 2 - 10 });
  doc.text([ex.tel ? 'Tel./WhatsApp ' + ex.tel : '', ex.email || ''].filter(Boolean), W / 2 + 10, 60.5);

  const body = (q.items || []).map((it, i) => [i + 1, it.sku, it.nombre, fmt(it.qty, 2), it.unidad, money(it.precio), money(it.qty * it.precio)]);
  doc.autoTable({
    startY: 73, head: [['#', 'Clave', 'Descripción', 'Cant.', 'Unidad', 'P. unitario', 'Importe']], body,
    theme: 'striped', margin: { left: M, right: M },
    styles: { fontSize: 8.5, cellPadding: 1.8, textColor: 30 },
    headStyles: { fillColor: AZ, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 248, 252] },
    columnStyles: { 0: { cellWidth: 8, halign: 'center' }, 1: { cellWidth: 28, fontSize: 7.5 }, 3: { halign: 'right', cellWidth: 16 }, 4: { cellWidth: 16 }, 5: { halign: 'right', cellWidth: 25 }, 6: { halign: 'right', cellWidth: 27 } }
  });
  let y = doc.lastAutoTable.finalY + 6;
  if (y > H - 70) { doc.addPage(); y = 20; }
  const rows = [['Subtotal', money(t.sub)]];
  if (t.descuento > 0) rows.push([`Descuento ${fmt(q.descuento, 2)}%`, '-' + money(t.descuento)]);
  rows.push([q.recoge ? 'Flete (recoge en bodega)' : `Flete ${t.fleteCobrado === 0 ? '(sin costo)' : ''}`, money(t.fleteCobrado)]);
  rows.push(['Subtotal antes de IVA', money(t.subtotal)]);
  rows.push([`IVA ${S.iva}%`, money(t.iva)]);
  doc.setFontSize(9.5);
  rows.forEach((r, i) => {
    doc.setTextColor(60); doc.setFont('helvetica', 'normal');
    doc.text(r[0], W - M - 50, y + i * 5.6, { align: 'right' });
    doc.setTextColor(20); doc.text(r[1], W - M, y + i * 5.6, { align: 'right' });
  });
  y += rows.length * 5.6 + 1;
  doc.setFillColor(...AZ); doc.roundedRect(W - M - 92, y - 1, 92, 10, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text('TOTAL', W - M - 88, y + 5.8); doc.text(money(t.total), W - M - 3, y + 5.8, { align: 'right' });

  doc.setTextColor(60); doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
  doc.text(`Peso aproximado: ${fmt(t.peso)} kg`, M, y - rows.length * 5.6 + 4);
  if (q.notas) { doc.setFont('helvetica', 'bold'); doc.text('Notas:', M, y - rows.length * 5.6 + 10); doc.setFont('helvetica', 'normal'); doc.text(String(q.notas), M, y - rows.length * 5.6 + 14.5, { maxWidth: W - 2 * M - 100 }); }

  y += 18;
  if (y > H - 30) { doc.addPage(); y = 20; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(...OSC); doc.text('Condiciones comerciales', M, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.setTextColor(80);
  doc.text(String(S.condiciones || ''), M, y + 4.5, { maxWidth: W - 2 * M });

  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...AZ); doc.setLineWidth(0.4); doc.line(M, H - 13, W - M, H - 13);
    doc.setFontSize(7.5); doc.setTextColor(110);
    doc.text(`${S.corto || 'DPP'} · ${S.telefonos || ''} · ${S.web || ''} · ${S.redes || ''}`, M, H - 8.5);
    doc.text(`Página ${i} de ${pages}`, W - M, H - 8.5, { align: 'right' });
  }
  return doc;
}

/* ---------- Datos de ejemplo ---------- */
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildSeed(withDemo) {
  const S0 = window.DPP_SEED;
  const d = {
    products: clone(S0.products), rules: clone(S0.rules), zones: clone(S0.zones), vehicles: clone(S0.vehicles),
    industries: clone(S0.industries), settings: [clone(S0.settings)], users: [], clients: [], quotes: [], activity: []
  };
  d.users.push({ id: 'u1', rol: 'admin', nombre: 'Administrador DPP', usuario: 'admin', pin: '1234', tel: '', email: '', zonas: [], meta: 0, activo: true });
  if (!withDemo) return d;
  const R = rng(20261209), pick = a => a[Math.floor(R() * a.length)];
  const execs = [
    ['u2', 'Roberto Salinas', 'roberto', '1111', '5500000102', ['z1', 'z2', 'z9', 'z12'], 900000],
    ['u3', 'Patricia Gómez', 'patricia', '2222', '5500000103', ['z3', 'z4', 'z5'], 800000],
    ['u4', 'Jorge Ramírez', 'jorge', '3333', '5500000104', ['z6', 'z7', 'z8'], 700000],
    ['u5', 'Lucía Hernández', 'lucia', '4444', '5500000105', ['z10', 'z11'], 600000]
  ];
  execs.forEach(([id, nombre, usuario, pin, tel, zonas, meta]) => d.users.push({ id, rol: 'ejecutivo', nombre, usuario, pin, tel, email: '', zonas, meta, activo: true, demo: true }));
  const nombres = ['Constructora Álamo', 'Grupo Edifica Norte', 'Interiores Ramírez', 'Plafones y Acabados Vega', 'Desarrollos Torre Alta', 'Ferretería La Esperanza',
    'Arquitectura Moderna MX', 'Instalaciones Tablarock Pro', 'Obras Civiles del Valle', 'Corporativo Reforma Facilities', 'Ferretería El Clavo', 'Inmobiliaria Santa Fe Habitat',
    'Acabados Finos Coyoacán', 'Constructora Puente Real', 'Drywall Express', 'Remodelaciones Hogar Feliz', 'Grupo Constructor Oriente', 'Despacho Taller 21',
    'Materiales Ecatepec', 'Construcciones Neza', 'Proyectos Integrales Izcalli', 'Mantenimiento Industrial Vallejo', 'Sr. Fernando López (particular)', 'Plafonería Tlalpan',
    'Obra Pública Delegacional', 'Edificaciones Polanco', 'Interiorismo Roma Norte', 'Ferretería y Tlapalería Juárez'];
  const contactos = ['Ing. Martínez', 'Arq. Sánchez', 'Sr. Pérez', 'Lic. Torres', 'Ing. Flores', 'Sra. Morales', 'Arq. Rivera', 'Sr. Castillo', 'Ing. Ortega', 'Sra. Núñez'];
  const indPorNombre = n => /Constructora|Constructor|Obras|Construcciones|Edificaciones/.test(n) ? 'i1' : /Desarrollos|Inmobiliaria|Proyectos/.test(n) ? 'i2' :
    /Interiores|Plafones|Instalaciones|Drywall|Acabados|Plafonería|Remodelaciones/.test(n) ? 'i3' : /Ferretería|Materiales/.test(n) ? 'i4' :
    /Arquitectura|Despacho|Interiorismo/.test(n) ? 'i5' : /Obra Pública/.test(n) ? 'i6' : /Corporativo|Mantenimiento/.test(n) ? 'i7' : 'i8';
  const zoneExec = z => (execs.find(e => e[5].includes(z)) || execs[0])[0];
  nombres.forEach((n, i) => {
    const z = d.zones[i % d.zones.length];
    const ind = indPorNombre(n);
    const big = ['i1', 'i2'].includes(ind);
    const cred = R() < 0.6 ? pick([15, 30, 30, 45, 60]) : 0;
    d.clients.push({
      id: 'c' + (i + 1), nombre: pick(contactos), empresa: n, tel: '55' + String(10000000 + Math.floor(R() * 89999999)), email: '',
      rfc: '', industriaId: ind, zonaId: z.id, direccion: z.nombre.split('(')[0].trim() + ', CDMX',
      lat: r2((z.lat + (R() - 0.5) * 0.045) * 1e4) / 1e4, lng: r2((z.lng + (R() - 0.5) * 0.045) * 1e4) / 1e4,
      potencial: Math.round((big ? 120000 + R() * 300000 : 15000 + R() * 90000) / 1000) * 1000,
      diasCredito: cred, diasPago: cred ? cred + Math.round((R() - 0.4) * 25) : '',
      creditoLimite: cred ? Math.round((big ? 150000 + R() * 250000 : 30000 + R() * 60000) / 5000) * 5000 : 0,
      ejecutivoId: zoneExec(z.id), alta: addDays(today(), -Math.floor(60 + R() * 1500)), notas: '', pin: i === 0 ? '0000' : '', demo: true, origen: 'captura'
    });
  });
  d.clients[0].tel = '5500000001';
  // cliente recién registrado por la app
  d.clients.push({ id: 'c99', nombre: 'Arq. Daniela Ruiz', empresa: 'Estudio Ruiz Interiores', tel: '5500000099', email: '', industriaId: 'i5', zonaId: 'z5',
    direccion: 'Del Valle, Benito Juárez', lat: 19.3852, lng: -99.1675, potencial: 60000, diasCredito: 0, diasPago: '', creditoLimite: 0, ejecutivoId: 'u3',
    alta: addDays(today(), -1), notas: 'Se registró desde la app', pin: '9999', demo: true, origen: 'registro', nuevo: true });

  const prods = d.products, idx = {};
  prods.forEach(p => { idx[p.sku] = p; });
  const baskets = [
    ['PR-REG12-48', 'PFR-POS63-26', 'PFR-CAN63-26', 'TP-CS6X1', 'TP-FR7X716', 'PR-CINTAPAP', 'PR-RMSTD'],
    ['PR-CEI12-48', 'PFR-LIST-26', 'PFR-CCAR-22', 'PFR-AAM-26', 'TP-ALAM12', 'TP-CS6X1', 'PR-RMSTD'],
    ['ARM-704', 'ARM-PRE-TP', 'ARM-PRE-T122', 'ARM-PRE-T61', 'ARM-PRE-ANG', 'TP-ALAM12'],
    ['PR-PMB12-48', 'PFR-POSFAC-20', 'PFR-CAN63-20', 'TP-PMB8X112', 'PR-CINTAFV', 'PR-BASEMAX'],
    ['PR-GRD12-48', 'PR-FRX58-48', 'PFR-POS92-26', 'PFR-CAN92-26', 'TP-CS6X158', 'PR-RMLIGHT'],
    ['PR-LIG12-48', 'PFR-POS41-26', 'PFR-CAN41-26', 'TP-CS6X1', 'PR-CINTAPAP', 'PR-RMSTD', 'BYP-PRO4', 'SOU-ACRY']
  ];
  let folio = 0;
  const statusPick = age => {
    if (age < 12) return pick(['Solicitada', 'Borrador', 'Enviada', 'Enviada', 'Negociación', 'Ganada']);
    if (age < 35) return pick(['Enviada', 'Negociación', 'Ganada', 'Ganada', 'Perdida']);
    return pick(['Ganada', 'Ganada', 'Ganada', 'Perdida', 'Perdida']);
  };
  d.clients.filter(c => c.id !== 'c99').forEach(c => {
    const nq = 1 + Math.floor(R() * 5) + (['i1', 'i2'].includes(c.industriaId) ? 3 : 0);
    for (let k = 0; k < nq; k++) {
      const age = Math.floor(R() * 240);
      const fecha = addDays(today(), -age);
      const bk = pick(baskets);
      const scale = (['i1', 'i2'].includes(c.industriaId) ? 6 : 1.5) * (0.4 + R());
      const items = bk.map(sku => {
        const p = idx[sku];
        const q = p.cat === 'Paneles de yeso' || p.cat.startsWith('Armstrong p') ? Math.ceil(20 * scale) :
          p.unidad === 'caja' || p.unidad === 'cubeta' || p.unidad === 'saco' || p.unidad === 'rollo' ? Math.max(1, Math.ceil(2 * scale)) : Math.ceil(12 * scale);
        return { pid: p.id, sku: p.sku, nombre: p.nombre, unidad: p.unidad, qty: q, precio: p.precio, costo: p.costo, peso: p.peso };
      });
      const st = statusPick(age);
      folio++;
      const q = {
        id: 'q' + folio, folio: 'DPP-' + String(folio).padStart(5, '0'), clienteId: c.id, ejecutivoId: c.ejecutivoId, fecha, items,
        descuento: R() < 0.3 ? pick([3, 5, 7]) : 0, flete: { modo: 'auto' }, notas: '', status: st, vigencia: 15, demo: true,
        historial: [{ fecha, texto: 'Cotización creada' }]
      };
      if (st !== 'Borrador' && st !== 'Solicitada') { q.fechaEnvio = fecha; q.historial.push({ fecha, texto: 'Enviada al cliente' }); }
      if (OPEN.includes(st)) q.seguimiento = addDays(fecha, 2 + Math.floor(R() * 6));
      if (st === 'Ganada') { q.fechaCierre = addDays(fecha, Math.floor(R() * 8)); if (q.fechaCierre > today()) q.fechaCierre = today(); q.pagada = age > 40 || R() < 0.5; q.entregada = age > 25 || R() < 0.15; }
      if (st === 'Perdida') { q.fechaCierre = addDays(fecha, Math.floor(R() * 12)); if (q.fechaCierre > today()) q.fechaCierre = today(); q.motivo = pick(['Precio', 'Tiempo de entrega', 'Se fue con la competencia', 'Sin respuesta', 'Proyecto cancelado']); }
      d.quotes.push(q);
    }
  });
  // algunas ventas cerradas en el mes actual para que el tablero tenga vida
  const m0 = today().slice(0, 8) + '01', dom = Number(today().slice(8, 10));
  d.quotes.filter(q => q.fecha >= addDays(m0, -20) && q.status !== 'Perdida').forEach(q => {
    if (R() < 0.45) {
      q.status = 'Ganada';
      const dia = addDays(m0, Math.floor(R() * dom));
      q.fechaCierre = dia < q.fecha ? q.fecha : dia;
      if (q.fechaCierre > today()) q.fechaCierre = today();
      q.entregada = R() < 0.4; q.pagada = R() < 0.3; delete q.seguimiento;
      q.historial.push({ fecha: q.fechaCierre, texto: 'Venta cerrada' });
    }
  });
  d.settings[0].folioSeq = folio;
  // calcular totales con la configuración recién creada
  const prev = DB.data; DB.data = d;
  d.quotes.forEach(stampTotals);
  DB.data = prev;
  return d;
}
