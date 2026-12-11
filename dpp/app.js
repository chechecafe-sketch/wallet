/* =========================================================
   DPP · Pantallas
   ========================================================= */
'use strict';

const S = window.S = { user: null, draft: null, view: {}, map: null };
const A = {};   // acciones por click  (data-a)
const I = {};   // acciones por input  (data-i)

/* ---------- Arranque ---------- */
function boot() {
  DB.load(); resetIdx(); DB.connect();
  if (localStorage.getItem('dpp_grande') === '1') document.body.classList.add('grande');
  loadLogo('dpp', '/dpp/assets/dpp-logo.png');
  loadLogo('pr', '/dpp/assets/panel-rey.png');
  try {
    const ses = JSON.parse(localStorage.getItem('dpp_session') || 'null');
    if (ses) {
      if (ses.tipo === 'cliente') { const c = DB.get('clients', ses.id); if (c) S.user = { id: c.id, rol: 'cliente', nombre: c.nombre || c.empresa }; }
      else { const u = DB.get('users', ses.id); if (u && u.activo !== false) S.user = u; }
    }
  } catch (e) {}
  window.addEventListener('hashchange', render);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onInput);
  document.addEventListener('keydown', onKey);
  if (DB.supa) DB.sync().then(r => { if (r.ok) { invalidate(); resetIdx(); render(); } });
  setInterval(() => { if (DB.supa && S.user) DB.sync().then(r => { if (r.ok) invalidate(); }); }, 90000);
  render();
}
function onClick(e) {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el, e); }
}
function onInput(e) {
  const el = e.target.closest('[data-i]');
  if (!el) return;
  const fn = I[el.dataset.i];
  if (fn) fn(el, e);
}
function onKey(e) {
  if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal();
  if (!S.user) return;
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    const s = $('#q-search'); if (s) { e.preventDefault(); s.focus(); }
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && $('#q-search')) { e.preventDefault(); A.cotGuardar(); }
}
function toast(msg, cls) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast ' + (cls || '');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}
function openModal(html, wide) {
  const m = $('#modal'); m.innerHTML = `<div class="box ${wide ? 'wide' : ''}">${html}</div>`; m.classList.remove('hidden');
  const f = m.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 30);
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }
A.closeModal = closeModal;
$('#modal') && $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function go(h) { if (location.hash === h) render(); else location.hash = h; }
A.go = el => go(el.dataset.h);

/* ---------- Permisos y alcance ---------- */
const isAdmin = () => S.user && S.user.rol === 'admin';
const isStaff = () => S.user && (S.user.rol === 'admin' || S.user.rol === 'ejecutivo');
const isClient = () => S.user && S.user.rol === 'cliente';
function myQuotes() {
  const all = DB.all('quotes');
  if (isAdmin()) return all;
  if (isClient()) return all.filter(q => q.clienteId === S.user.id);
  return all.filter(q => q.ejecutivoId === S.user.id);
}
function myClients() {
  const all = DB.all('clients');
  if (isAdmin()) return all;
  return all.filter(c => c.ejecutivoId === S.user.id);
}

/* ---------- Render principal ---------- */
const NAV = [
  { h: 'inicio', ic: '<i class="ico i-home"></i>', t: 'Inicio', roles: ['admin', 'ejecutivo', 'cliente'] },
  { h: 'cotizar', ic: '<i class="ico i-bolt"></i>', t: 'Cotizar', roles: ['admin', 'ejecutivo'] },
  { h: 'cotizar', ic: '<i class="ico i-cart"></i>', t: 'Pedir cotización', roles: ['cliente'] },
  { h: 'cotizaciones', ic: '<i class="ico i-clipboard"></i>', t: 'Cotizaciones', roles: ['admin', 'ejecutivo', 'cliente'] },
  { h: 'cierres', ic: '<i class="ico i-trend"></i>', t: 'Cierres', roles: ['admin', 'ejecutivo'] },
  { h: 'clientes', ic: '<i class="ico i-users"></i>', t: 'Clientes', roles: ['admin', 'ejecutivo'] },
  { h: 'mapa', ic: '<i class="ico i-map"></i>', t: 'Mapa', roles: ['admin', 'ejecutivo'] },
  { h: 'rutas', ic: '<i class="ico i-truck"></i>', t: 'Rutas', roles: ['admin', 'ejecutivo'] },
  { h: 'calculadora', ic: '<i class="ico i-calc"></i>', t: 'Calculadora', roles: ['admin', 'ejecutivo', 'cliente'] },
  { h: 'catalogo', ic: '<i class="ico i-box"></i>', t: 'Catálogo', roles: ['admin', 'ejecutivo', 'cliente'] },
  { h: 'admin', ic: '<i class="ico i-sliders"></i>', t: 'Admin', roles: ['admin'] }
];
const VIEWS = {};
function render() {
  if (S.map) { try { S.map.remove(); } catch (e) {} S.map = null; }
  const app = $('#app');
  if (!S.user) { app.innerHTML = viewLogin(); return; }
  const parts = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  const route = parts[0];
  const nav = NAV.filter(n => n.roles.includes(S.user.rol));
  if (!VIEWS[route] || !nav.find(n => n.h === route) && !['cliente'].includes(route)) { location.hash = '#/inicio'; return; }
  const overdue = isStaff() ? myQuotes().filter(followOverdue).length : 0;
  const navHtml = cls => nav.map(n => `<a href="#/${n.h}" class="${n.h === route ? 'on' : ''}"><span class="ic">${n.ic}</span><span>${n.t}</span>${n.h === 'cierres' && overdue ? `<span class="badge rojo">${overdue}</span>` : ''}</a>`).join('');
  let content = '', after = null;
  try {
    const r = VIEWS[route](parts.slice(1));
    content = typeof r === 'string' ? r : r.html; after = r.after;
  } catch (err) { console.error(err); content = `<div class="card">Ocurrió un error: ${esc(err.message)}</div>`; }
  app.innerHTML = `
    <header class="topbar">
      <img class="logo-dpp" src="/dpp/assets/dpp-logo.png" alt="DPP">
      <img class="logo-pr" src="/dpp/assets/panel-rey.png" alt="Panel Rey">
      <div class="user"><b>${esc(S.user.nombre)}</b>${{ admin: 'Administrador', ejecutivo: 'Ejecutivo de ventas', cliente: 'Cliente' }[S.user.rol]}</div>
      <button class="iconbtn" data-a="fontToggle" title="Letra más grande">A+</button>
      ${DB.supa ? '<button class="iconbtn" data-a="syncNow" title="Sincronizar"><i class="ico i-sync"></i></button>' : ''}
      <button class="iconbtn" data-a="logout" title="Salir"><i class="ico i-logout"></i></button>
    </header>
    <div class="shell">
      <nav class="sidenav">${navHtml()}</nav>
      <main id="main">${content}</main>
    </div>
    <nav class="bottomnav">${navHtml()}</nav>`;
  window.scrollTo(0, 0);
  const tok = render.tok = (render.tok || 0) + 1;
  if (after) setTimeout(() => { if (tok === render.tok) after(); }, 0);
}
A.fontToggle = () => { document.body.classList.toggle('grande'); localStorage.setItem('dpp_grande', document.body.classList.contains('grande') ? '1' : '0'); };
A.logout = () => { S.view = { loginTab: isClient() ? 'cliente' : 'staff' }; S.user = null; S.draft = null; localStorage.removeItem('dpp_session'); location.hash = ''; render(); };
A.syncNow = async () => { toast('Sincronizando…'); const r = await DB.sync(); invalidate(); resetIdx(); toast(r.msg, r.ok ? 'ok' : 'err'); render(); };

/* =========================================================
   LOGIN Y REGISTRO
   ========================================================= */
function viewLogin() {
  const tab = S.view.loginTab || 'staff';
  const zonas = DB.all('zones').map(z => `<option value="${z.id}">${esc(z.nombre)}</option>`).join('');
  const inds = DB.all('industries').map(i => `<option value="${i.id}">${esc(i.nombre)}</option>`).join('');
  const hasDemo = DB.all('users').some(u => u.demo);
  let body;
  if (tab === 'registro') {
    body = `
      <h2>Registro de cliente</h2>
      <p class="muted small">Llena tus datos y te asignamos un ejecutivo de tu zona.</p>
      <label class="f">Tu nombre<input id="rg-nombre" type="text" autocomplete="name"></label>
      <label class="f">Empresa (opcional)<input id="rg-empresa" type="text" autocomplete="organization"></label>
      <label class="f">Teléfono / WhatsApp (10 dígitos)<input id="rg-tel" type="tel" inputmode="numeric" autocomplete="tel"></label>
      <label class="f">Correo<input id="rg-email" type="email" autocomplete="email"></label>
      <label class="f">¿A qué te dedicas?<select id="rg-ind">${inds}</select></label>
      <label class="f">Dirección de obra o negocio<input id="rg-dir" type="text" autocomplete="street-address"></label>
      <label class="f">Zona<select id="rg-zona">${zonas}</select></label>
      <button class="btn sec block" data-a="rgUbicar"><i class="ico i-pin"></i> Usar mi ubicación</button>
      <p id="rg-geo" class="small muted"></p>
      <label class="f">Crea un NIP de 4 números<input id="rg-pin" type="password" inputmode="numeric" maxlength="6"></label>
      <button class="btn xl block verde" data-a="registrar">Registrarme</button>
      <p class="center"><a href="#" data-a="loginTab" data-t="cliente">Ya tengo cuenta</a></p>`;
  } else {
    const cli = tab === 'cliente';
    body = `
      <div class="tabs">
        <button class="${!cli ? 'on' : ''}" data-a="loginTab" data-t="staff">Personal DPP</button>
        <button class="${cli ? 'on' : ''}" data-a="loginTab" data-t="cliente">Soy cliente</button>
      </div>
      <label class="f">${cli ? 'Teléfono' : 'Usuario'}<input id="lg-user" type="${cli ? 'tel' : 'text'}" autocomplete="username" autocapitalize="none" autofocus></label>
      <label class="f">NIP<input id="lg-pin" type="password" inputmode="numeric" autocomplete="current-password"></label>
      <button class="btn xl block" data-a="login">Entrar</button>
      ${cli ? '<button class="btn sec block" style="margin-top:10px" data-a="loginTab" data-t="registro">Soy cliente nuevo: registrarme</button>' : ''}
      ${hasDemo ? `<div class="demo"><b>Datos de prueba</b><br>Admin: <code>admin</code> / <code>1234</code> · Ejecutivo: <code>roberto</code> / <code>1111</code><br>Cliente: tel. <code>5500000001</code> / NIP <code>0000</code></div>` : ''}
      <p class="center small"><a href="#" data-a="srvConfig">Configurar servidor</a></p>`;
  }
  return `<div class="login-wrap"><div class="login">
    <div class="logos"><img class="dpp" src="/dpp/assets/dpp-logo.png" alt="DPP"><img class="pr" src="/dpp/assets/panel-rey.png" alt="Panel Rey"></div>
    ${body}</div></div>`;
}
A.loginTab = el => { S.view.loginTab = el.dataset.t; render(); };
A.login = () => {
  const u = $('#lg-user').value.trim(), pin = $('#lg-pin').value.trim();
  if (S.view.loginTab === 'cliente') {
    const c = DB.all('clients').find(c => digits(c.tel) === digits(u) && c.pin && c.pin === pin);
    if (!c) return toast('Teléfono o NIP incorrecto', 'err');
    S.user = { id: c.id, rol: 'cliente', nombre: c.nombre || c.empresa };
    localStorage.setItem('dpp_session', JSON.stringify({ tipo: 'cliente', id: c.id }));
  } else {
    const us = DB.all('users').find(x => x.usuario.toLowerCase() === u.toLowerCase() && x.pin === pin && x.activo !== false);
    if (!us) return toast('Usuario o NIP incorrecto', 'err');
    S.user = us;
    localStorage.setItem('dpp_session', JSON.stringify({ tipo: 'staff', id: us.id }));
  }
  location.hash = '#/inicio'; render();
};
A.rgUbicar = () => {
  if (!navigator.geolocation) return toast('Tu equipo no permite ubicación', 'err');
  $('#rg-geo').textContent = 'Buscando ubicación…';
  navigator.geolocation.getCurrentPosition(p => {
    S.view.rgGeo = { lat: p.coords.latitude, lng: p.coords.longitude };
    const z = zoneFor(p.coords.latitude, p.coords.longitude);
    if (z) $('#rg-zona').value = z.id;
    $('#rg-geo').textContent = 'Ubicación encontrada' + (z ? ': ' + z.nombre : '');
  }, () => { $('#rg-geo').textContent = 'No se pudo obtener la ubicación. Elige tu zona en la lista.'; }, { enableHighAccuracy: true, timeout: 10000 });
};
A.registrar = () => {
  const v = id => $(id).value.trim();
  const nombre = v('#rg-nombre'), tel = digits(v('#rg-tel')), pin = v('#rg-pin');
  if (!nombre) return toast('Escribe tu nombre', 'err');
  if (tel.length !== 10) return toast('El teléfono debe tener 10 dígitos', 'err');
  if (!/^\d{4,6}$/.test(pin)) return toast('El NIP debe ser de 4 a 6 números', 'err');
  if (DB.all('clients').some(c => digits(c.tel) === tel && c.pin)) return toast('Ese teléfono ya está registrado. Entra con tu NIP.', 'err');
  const zonaId = v('#rg-zona'), z = DB.get('zones', zonaId), g = S.view.rgGeo;
  const existing = DB.all('clients').find(c => digits(c.tel) === tel);
  const c = existing || { id: uid('c'), alta: today(), potencial: 0, diasCredito: 0, diasPago: '', creditoLimite: 0, origen: 'registro' };
  Object.assign(c, {
    nombre, empresa: v('#rg-empresa'), tel, email: v('#rg-email'), industriaId: v('#rg-ind'), direccion: v('#rg-dir'), zonaId,
    lat: g ? g.lat : z.lat + (Math.random() - 0.5) * 0.01, lng: g ? g.lng : z.lng + (Math.random() - 0.5) * 0.01, pin, nuevo: true
  });
  if (!c.ejecutivoId) c.ejecutivoId = autoAssign(zonaId);
  DB.put('clients', c);
  logActivity('registro', `Nuevo cliente registrado: ${c.empresa || c.nombre} → asignado a ${userName(c.ejecutivoId)}`, c.id);
  S.user = { id: c.id, rol: 'cliente', nombre: c.nombre };
  localStorage.setItem('dpp_session', JSON.stringify({ tipo: 'cliente', id: c.id }));
  S.view.rgGeo = null;
  toast('¡Bienvenido! Ya tienes ejecutivo asignado', 'ok');
  location.hash = '#/inicio'; render();
};
A.srvConfig = () => {
  const s = DB.S;
  openModal(`<h2>Servidor de datos (opcional)</h2>
    <p class="small muted">Sin servidor, los datos se guardan solo en este equipo. Con Supabase se comparten entre todos los equipos (computadora, Android, iPhone).</p>
    <label class="f">URL de Supabase<input id="sv-url" type="text" value="${esc(s.supaUrl)}" placeholder="https://xxxx.supabase.co"></label>
    <label class="f">Llave pública (anon)<input id="sv-key" type="text" value="${esc(s.supaKey)}"></label>
    <div class="row"><button class="btn" data-a="srvSave">Guardar y sincronizar</button><button class="btn sec" data-a="closeModal">Cancelar</button></div>`);
};
A.srvSave = async () => {
  DB.S.supaUrl = $('#sv-url').value.trim(); DB.S.supaKey = $('#sv-key').value.trim(); DB.save();
  closeModal();
  if (DB.connect()) { toast('Conectando…'); const r = await DB.sync(); invalidate(); resetIdx(); toast(r.msg, r.ok ? 'ok' : 'err'); }
  else toast('Servidor desactivado: datos solo en este equipo');
  render();
};

/* =========================================================
   INICIO
   ========================================================= */
VIEWS.inicio = () => {
  if (isClient()) return viewInicioCliente();
  const qs = myQuotes(), open = qs.filter(isOpen), mk = monthKey(today());
  const wonMonth = qs.filter(q => q.status === 'Ganada' && monthKey(q.fechaCierre) === mk);
  const wonAmt = wonMonth.reduce((a, q) => a + (q.base || 0), 0);
  const meta = isAdmin() ? DB.all('users').filter(u => u.rol === 'ejecutivo' && u.activo !== false).reduce((a, u) => a + (Number(u.meta) || 0), 0) : Number(S.user.meta) || 0;
  const d90 = addDays(today(), -90);
  const closed90 = qs.filter(q => (q.status === 'Ganada' || q.status === 'Perdida') && (q.fechaCierre || '') >= d90);
  const rate = closed90.length ? closed90.filter(q => q.status === 'Ganada').length / closed90.length * 100 : 0;
  const overdue = open.filter(followOverdue);
  const nuevos = myClients().filter(c => c.nuevo);
  const sc = scores();
  const dormidos = myClients().filter(c => sc[c.id] && sc[c.id].tier === 'A' && (sc[c.id].rec == null || sc[c.id].rec > 60)).slice(0, 6);
  const top = open.slice().sort((a, b) => quotePriority(b) - quotePriority(a)).slice(0, 6);
  const pct = meta ? Math.min(100, wonAmt / meta * 100) : 0;
  return `
    <div class="row between"><h1>Buen día, ${esc(S.user.nombre.split(' ')[0])}</h1><span class="muted">${fdate(today())}</span></div>
    <div class="grid g3" style="margin-bottom:16px">
      <button class="btn xl" data-a="go" data-h="#/cotizar"><i class="ico i-bolt"></i> Nueva cotización</button>
      <button class="btn xl sec" data-a="go" data-h="#/calculadora"><i class="ico i-calc"></i> ¿Cuánto material?</button>
      <button class="btn xl naranja" data-a="go" data-h="#/cierres"><i class="ico i-trend"></i> Cerrar ventas</button>
    </div>
    <div class="grid g4">
      <div class="kpi"><div class="l">Cotizaciones abiertas</div><div class="v">${open.length}</div><div class="small muted">${money0(open.reduce((a, q) => a + (q.total || 0), 0))}</div></div>
      <div class="kpi"><div class="l">Vendido este mes</div><div class="v">${money0(wonAmt)}</div>${meta ? `<div class="bar ${pct >= 80 ? 'verde' : pct >= 50 ? '' : 'naranja'}" style="margin-top:6px"><i style="width:${pct}%"></i></div><div class="small muted">${fmt(pct)}% de la meta ${money0(meta)}</div>` : ''}</div>
      <div class="kpi"><div class="l">Tasa de cierre (90 días)</div><div class="v">${fmt(rate)}%</div><div class="small muted">${closed90.length} cerradas</div></div>
      <div class="kpi ${overdue.length ? 'alerta' : ''}"><div class="l">Seguimientos vencidos</div><div class="v">${overdue.length}</div><div class="small muted">${overdue.length ? '¡Hay que llamar hoy!' : 'Al día <i class="ico i-check"></i>'}</div></div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><h2><i class="ico i-target"></i> Lo primero de hoy</h2>${top.length ? top.map(quoteRow).join('') : '<div class="empty">Sin cotizaciones abiertas</div>'}</div>
      <div>
        <div class="card"><h2><i class="ico i-userplus"></i> Clientes nuevos por atender ${nuevos.length ? `<span class="badge rojo">${nuevos.length}</span>` : ''}</h2>
          ${nuevos.length ? nuevos.map(c => `<div class="list-item warn"><div class="grow"><b>${esc(c.empresa || c.nombre)}</b><div class="small muted">${esc(c.nombre)} · ${esc(zoneName(c.zonaId))} · ${esc(userName(c.ejecutivoId))}</div></div>
            <a class="btn sm wa" href="https://wa.me/${waPhone(c.tel)}" target="_blank">WhatsApp</a><button class="btn sm sec" data-a="go" data-h="#/cliente/${c.id}">Ver</button></div>`).join('') : '<div class="empty">Nadie esperando</div>'}
        </div>
        <div class="card"><h2><i class="ico i-clock"></i> Clientes clave sin comprar (60+ días)</h2>
          ${dormidos.length ? dormidos.map(c => `<div class="list-item"><span class="score A">${sc[c.id].score}</span><div class="grow"><b>${esc(c.empresa || c.nombre)}</b><div class="small muted">Última compra: ${sc[c.id].st.last ? fdate(sc[c.id].st.last) : 'nunca'}</div></div>
            <a class="btn sm wa" href="https://wa.me/${waPhone(c.tel)}?text=${encodeURIComponent('Hola ' + (c.nombre || '') + ', le saluda ' + S.user.nombre + ' de DPP. ¿Tiene alguna obra en puerta? Le preparo cotización hoy mismo.')}" target="_blank">Reactivar</a></div>`).join('') : '<div class="empty">Todos tus clientes clave están activos</div>'}
        </div>
      </div>
    </div>`;
};
function viewInicioCliente() {
  const c = DB.get('clients', S.user.id);
  if (!c) { setTimeout(A.logout, 0); return ''; }
  const ex = DB.get('users', c.ejecutivoId) || {};
  const qs = myQuotes().sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 5);
  return `<h1>Hola, ${esc(c.nombre)}</h1>
    <div class="card"><h2>Tu ejecutivo DPP</h2>
      <div class="row"><span class="score B">${initials(ex.nombre)}</span><div class="grow"><b style="font-size:1.2em">${esc(ex.nombre || 'Por asignar')}</b><div class="muted">${esc(zoneName(c.zonaId))}</div></div></div>
      <div class="row" style="margin-top:12px">${ex.tel ? `<a class="btn wa" href="https://wa.me/${waPhone(ex.tel)}" target="_blank"><i class="ico i-chat"></i> WhatsApp</a><a class="btn sec" href="tel:${digits(ex.tel)}"><i class="ico i-phone"></i> Llamar</a>` : ''}</div>
    </div>
    <div class="grid g3" style="margin:16px 0">
      <button class="btn xl" data-a="go" data-h="#/cotizar"><i class="ico i-cart"></i> Pedir cotización</button>
      <button class="btn xl sec" data-a="go" data-h="#/calculadora"><i class="ico i-calc"></i> Calcular material</button>
      <button class="btn xl sec" data-a="go" data-h="#/catalogo"><i class="ico i-box"></i> Ver catálogo</button>
    </div>
    <div class="card"><h2>Mis cotizaciones</h2>${qs.length ? qs.map(quoteRow).join('') : '<div class="empty">Aún no tienes cotizaciones</div>'}</div>`;
}
function quoteRow(q) {
  const od = followOverdue(q), ex = expiresIn(q);
  const cls = od ? 'alert' : q.status === 'Ganada' ? 'ok' : (isOpen(q) && ex <= 3) ? 'warn' : '';
  return `<div class="list-item ${cls}">
    <div class="grow"><div class="row" style="gap:8px"><b>${esc(q.folio || 'Borrador')}</b><span class="badge st-${q.status}">${q.status}</span>${od ? `<span class="badge rojo">Seguimiento vencido ${daysSince(q.seguimiento)}d</span>` : ''}</div>
      <div>${esc(clientName(q.clienteId))}</div>
      <div class="small muted">${fdate(q.fecha)}${isStaff() ? ' · ' + esc(userName(q.ejecutivoId)) : ''}${isOpen(q) && q.seguimiento ? ' · Seguimiento: ' + fdate(q.seguimiento) : ''}</div></div>
    <div class="right"><b>${money0(q.total)}</b><br><button class="btn sm sec" data-a="qOpen" data-id="${q.id}">Abrir</button></div></div>`;
}

/* =========================================================
   COTIZADOR
   ========================================================= */
function newDraft(clienteId) {
  return { id: null, folio: null, clienteId: clienteId || '', items: [], descuento: 0, flete: { modo: 'auto' }, recoge: false, notas: '', status: isClient() ? 'Solicitada' : 'Borrador', vigencia: DB.S.vigencia };
}
VIEWS.cotizar = (args) => {
  if (args[0] === 'nuevo' || !S.draft) { S.draft = newDraft(args[1]); if (args[0]) history.replaceState(null, '', '#/cotizar'); }
  if (isClient()) S.draft.clienteId = S.user.id;
  const d = S.draft;
  const clientes = (isAdmin() ? DB.all('clients') : isClient() ? [] : myClients().concat(DB.all('clients').filter(c => c.ejecutivoId !== S.user.id)));
  const c = DB.get('clients', d.clienteId);
  const chips = ['PR-REG12-48', 'PR-LIG12-48', 'PR-GRD12-48', 'PR-FRX58-48', 'PR-CEI12-48', 'PFR-POS63-26', 'PFR-CAN63-26', 'PFR-LIST-26', 'PFR-CCAR-22', 'TP-CS6X1', 'PR-CINTAPAP', 'PR-RMSTD']
    .map(bySku).filter(Boolean);
  const html = `
    <div class="row between"><h1>${isClient() ? '<i class="ico i-cart"></i> Pedir cotización' : d.id ? '<i class="ico i-edit"></i> Cotización ' + esc(d.folio) : '<i class="ico i-bolt"></i> Nueva cotización'}</h1>
      <div class="row">${d.id || d.items.length ? '<button class="btn sm sec" data-a="cotNueva"><i class="ico i-plus"></i> Empezar otra</button>' : ''}</div></div>
    <div class="cot">
      <div>
        ${isClient() ? '' : `<div class="card tight">
          <div class="row"><div class="grow"><input id="cot-cli" type="search" list="dl-cli" placeholder="Cliente: escribe nombre, empresa o teléfono" value="${c ? esc(cliLabel(c)) : ''}" data-i="cotCliente"></div>
            <button class="btn sec" data-a="cliNuevoRapido">+ Cliente</button></div>
          <datalist id="dl-cli">${clientes.map(x => `<option value="${esc(cliLabel(x))}">`).join('')}</datalist>
          <div id="cot-cliinfo" class="small" style="margin-top:8px">${cliInfo(c)}</div>
        </div>`}
        <div class="card tight" style="margin-top:12px">
          <div class="search-big"><span class="sico"><i class="ico i-search"></i></span>
            <input id="q-search" type="search" autocomplete="off" placeholder='Ej.: "20 regular 1/2"  ·  "poste 6.35"  ·  "tornillo 1"' data-i="cotBuscar" autofocus></div>
          <div class="small muted" style="margin-top:6px">Escribe la cantidad al inicio y presiona <b>Enter</b> para agregar. Flechas ↑↓ para elegir.</div>
          <div id="q-results"></div>
          <div class="chips">${chips.map(p => `<span class="chip" data-a="cotAdd" data-id="${p.id}">+ ${esc(p.nombre.replace(/ · .*/, '').slice(0, 34))}</span>`).join('')}</div>
        </div>
        <div class="card tight" style="margin-top:12px">
          <div class="tablewrap"><table class="t lineas"><thead><tr><th>Producto</th><th class="right">Cant.</th><th>Unidad</th><th class="right">Precio</th><th class="right">Importe</th><th></th></tr></thead>
            <tbody id="cot-lines"></tbody></table></div>
          <div class="row" style="margin-top:10px">
            <button class="btn sm sec" data-a="go" data-h="#/calculadora"><i class="ico i-calc"></i> Calcular material de una obra</button>
            ${d.items.length ? '<button class="btn sm sec" data-a="cotVaciar"><i class="ico i-trash"></i> Vaciar</button>' : ''}
          </div>
        </div>
        <div class="card tight" style="margin-top:12px">
          <label class="f">Notas para el cliente (salen en el PDF)<textarea id="cot-notas" data-i="cotNotas" placeholder="Ej.: Entrega en obra, horario de 8 a 14 h">${esc(d.notas)}</textarea></label>
        </div>
      </div>
      <div class="card totales" id="cot-tot"></div>
    </div>`;
  return { html, after: () => { renderLines(); renderTotals(); } };
};
const cliLabel = c => `${c.empresa || c.nombre}${c.empresa ? ' — ' + c.nombre : ''} · ${c.tel || ''}`;
function cliInfo(c) {
  if (!c) return '<span class="muted">Elige un cliente para calcular flete, crédito y prioridad.</span>';
  const s = scoreClient(c), cr = creditSuggest(c);
  return `<span class="badge ${s.tier}">${s.tier} · ${TIER_TXT[s.tier]} · ${s.score} pts</span>
    <span class="dot" style="background:${zoneColor(c.zonaId)}"></span> ${esc(zoneName(c.zonaId))} · ${fmt(kmFromBodega(c), 1)} km
    · Ejecutivo: <b>${esc(userName(c.ejecutivoId))}</b>
    ${cr.limite ? ` · Crédito disp.: <b style="color:${cr.disponible < 0 ? 'var(--rojo)' : 'var(--verde)'}">${money0(cr.disponible)}</b> (${c.diasCredito} días)` : ' · Contado'}`;
}
function renderLines() {
  const d = S.draft, tb = $('#cot-lines');
  if (!tb) return;
  if (!d.items.length) { tb.innerHTML = `<tr><td colspan="6" class="empty">Agrega productos con el buscador</td></tr>`; return; }
  tb.innerHTML = d.items.map((it, i) => {
    const below = isStaff() && it.costo && it.precio < it.costo;
    return `<tr>
      <td class="nom"><b>${esc(it.nombre)}</b><div class="small muted">${esc(it.sku)}</div></td>
      <td class="right"><input class="mini" type="number" inputmode="decimal" min="0" step="any" value="${it.qty}" data-i="lineQty" data-idx="${i}"></td>
      <td>${esc(it.unidad)}</td>
      <td class="right">${isClient() ? money(it.precio) : `<input class="mini" style="width:100px;${below ? 'border-color:var(--rojo)' : ''}" type="number" inputmode="decimal" min="0" step="any" value="${it.precio}" data-i="linePrice" data-idx="${i}">`}</td>
      <td class="right nowrap" id="imp-${i}"><b>${money(it.qty * it.precio)}</b></td>
      <td><button class="iconbtn" data-a="lineDel" data-idx="${i}" title="Quitar"><i class="ico i-x"></i></button></td></tr>`;
  }).join('');
}
function renderTotals() {
  const d = S.draft, box = $('#cot-tot');
  if (!box) return;
  const ae = document.activeElement, keep = ae && box.contains(ae) && ae.dataset.i ? { i: ae.dataset.i, pos: ae.type === 'text' ? ae.selectionStart : null } : null;
  drawTotals(d, box);
  if (keep) { const n = box.querySelector(`[data-i="${keep.i}"]`); if (n) { n.focus(); } }
}
function drawTotals(d, box) {
  const t = calcQuote(d), Ss = DB.S, c = DB.get('clients', d.clienteId);
  const margenBajo = t.margen < (Number(Ss.margenMinimo) || 0);
  const f = d.flete || { modo: 'auto' };
  box.innerHTML = `
    <h2>Resumen</h2>
    <div class="ln"><span>Subtotal (${d.items.length} productos)</span><b>${money(t.sub)}</b></div>
    ${isStaff() ? `<div class="ln"><span>Descuento %</span><input class="mini" type="number" min="0" max="100" step="any" value="${d.descuento || 0}" data-i="cotDesc"></div>` : ''}
    ${t.descuento ? `<div class="ln"><span>Descuento</span><b>-${money(t.descuento)}</b></div>` : ''}
    <div class="ln"><span>Flete ${d.recoge ? '(recoge en bodega)' : c ? `<span class="small muted">· ${esc(t.flete.vehiculo)}${t.flete.viajes > 1 ? ' ×' + t.flete.viajes : ''} · ${fmt(t.flete.km, 1)} km</span>` : '<span class="small muted">(elige cliente)</span>'}</span><b>${t.fleteCobrado ? money(t.fleteCobrado) : 'Sin costo'}</b></div>
    ${isStaff() ? `<div class="row small" style="gap:6px;margin:4px 0 6px">
      <select data-i="cotFleteModo" style="min-height:42px;padding:6px;flex:1">
        <option value="auto" ${f.modo === 'auto' ? 'selected' : ''}>Flete automático</option>
        <option value="manual" ${f.modo === 'manual' ? 'selected' : ''}>Flete manual</option>
        <option value="gratis" ${f.modo === 'gratis' ? 'selected' : ''}>Flete sin costo</option>
      </select>
      ${f.modo === 'manual' ? `<input class="mini" type="number" min="0" value="${f.manual || 0}" data-i="cotFleteManual">` : ''}
      <label class="row" style="gap:4px"><input type="checkbox" ${d.recoge ? 'checked' : ''} data-i="cotRecoge"> Recoge</label></div>
      ${f.modo === 'auto' && !d.recoge && t.base >= Ss.fleteGratisDesde ? `<div class="small muted">Flete sin costo por compra mayor a ${money0(Ss.fleteGratisDesde)}</div>` : ''}` : ''}
    <div class="ln"><span>IVA ${Ss.iva}%</span><b>${money(t.iva)}</b></div>
    <div class="ln total"><span>TOTAL</span><span>${money(t.total)}</span></div>
    <div class="small muted">Peso aprox. ${fmt(t.peso)} kg</div>
    ${isStaff() ? `<div class="interno"><b><i class="ico i-lock"></i> Solo interno (no sale en el PDF)</b>
      <div class="ln"><span>Costo de mercancía</span><span>${money(t.costo)}</span></div>
      <div class="ln"><span>Costo real del flete</span><span>${money(t.costoFlete)}</span></div>
      <div class="ln"><span>Utilidad</span><b style="color:${t.utilidad < 0 ? 'var(--rojo)' : 'var(--verde)'}">${money(t.utilidad)}</b></div>
      <div class="ln"><span>Margen</span><b style="color:${margenBajo ? 'var(--rojo)' : 'var(--verde)'}">${fmt(t.margen, 1)}%</b></div>
      ${margenBajo ? `<div style="color:var(--rojo)"><i class="ico i-alert"></i> Margen menor al mínimo de ${Ss.margenMinimo}%</div>` : ''}</div>` : ''}
    <div class="grid" style="margin-top:14px;gap:8px">
      <button class="btn verde xl" data-a="cotGuardar">${isClient() ? '<i class="ico i-send"></i> Enviar solicitud' : '<i class="ico i-save"></i> Guardar'}</button>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn sec" data-a="cotPDF"><i class="ico i-file"></i> PDF</button>
        <button class="btn sec" data-a="cotCorreo"><i class="ico i-mail"></i> Correo</button>
        <button class="btn wa" data-a="cotWA"><i class="ico i-chat"></i> WhatsApp</button>
        <button class="btn sec" data-a="cotImprimir"><i class="ico i-printer"></i> Imprimir</button>
      </div>
    </div>`;
}
function addToDraft(p, qty) {
  qty = Number(qty) || 1;
  const d = S.draft || (S.draft = newDraft());
  const ex = d.items.find(it => it.pid === p.id);
  if (ex) ex.qty = r2(Number(ex.qty) + qty);
  else d.items.push({ pid: p.id, sku: p.sku, nombre: p.nombre, unidad: p.unidad, qty, precio: p.precio, costo: p.costo, peso: p.peso });
}
function parseQtyQuery(v) {
  let m = /^\s*(\d+(?:[.,]\d+)?)\s+(.+)$/.exec(v);
  if (m) return { qty: Number(m[1].replace(',', '.')), q: m[2] };
  m = /^(.+?)\s+[x*]\s*(\d+(?:[.,]\d+)?)\s*$/i.exec(v);
  if (m) return { qty: Number(m[2].replace(',', '.')), q: m[1] };
  return { qty: 1, q: v };
}
I.cotBuscar = (el, e) => {
  if (e.type !== 'input') return;
  const { q } = parseQtyQuery(el.value);
  const res = q.trim().length ? searchProducts(q, 10) : [];
  S.view.res = res; S.view.sel = 0;
  drawResults();
};
function drawResults() {
  const box = $('#q-results'); if (!box) return;
  const res = S.view.res || [];
  const v = $('#q-search').value;
  if (!res.length) { box.innerHTML = v.trim() ? '<div class="results"><div class="r muted">Sin resultados. Prueba con otra palabra.</div></div>' : ''; return; }
  box.innerHTML = `<div class="results">${res.map((p, i) => `<div class="r ${i === S.view.sel ? 'sel' : ''}" data-a="cotAdd" data-id="${p.id}">
    <div><b>${esc(p.nombre)}</b><div class="small muted">${esc(p.sku)} · ${esc(p.marca)} · ${esc(p.unidad)}</div></div><div class="p">${money(p.precio)}</div></div>`).join('')}</div>`;
}
document.addEventListener('keydown', e => {
  if (e.target.id !== 'q-search') return;
  const res = S.view.res || [];
  if (e.key === 'ArrowDown') { e.preventDefault(); S.view.sel = Math.min(res.length - 1, (S.view.sel || 0) + 1); drawResults(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); S.view.sel = Math.max(0, (S.view.sel || 0) - 1); drawResults(); }
  else if (e.key === 'Enter') {
    e.preventDefault();
    const p = res[S.view.sel || 0];
    if (!p) return;
    const { qty } = parseQtyQuery(e.target.value);
    addToDraft(p, qty);
    e.target.value = ''; S.view.res = []; drawResults(); renderLines(); renderTotals();
    toast(`+ ${fmt(qty, 2)} ${p.unidad} ${p.nombre}`, 'ok');
  }
});
A.cotAdd = el => {
  const p = DB.get('products', el.dataset.id); if (!p) return;
  const s = $('#q-search');
  const { qty } = s ? parseQtyQuery(s.value) : { qty: 1 };
  addToDraft(p, qty);
  if (s) { s.value = ''; S.view.res = []; drawResults(); s.focus(); }
  renderLines(); renderTotals();
  toast(`+ ${p.nombre}`, 'ok');
};
I.cotCliente = el => {
  const v = el.value;
  const c = DB.all('clients').find(x => cliLabel(x) === v);
  if (c && c.id !== S.draft.clienteId) { S.draft.clienteId = c.id; $('#cot-cliinfo').innerHTML = cliInfo(c); renderTotals(); }
};
I.lineQty = (el, e) => {
  if (e.type !== 'input') return;
  const i = +el.dataset.idx, it = S.draft.items[i]; if (!it) return;
  it.qty = Math.max(0, Number(el.value) || 0);
  $('#imp-' + i).innerHTML = `<b>${money(it.qty * it.precio)}</b>`; renderTotals();
};
I.linePrice = (el, e) => {
  if (e.type !== 'input') return;
  const i = +el.dataset.idx, it = S.draft.items[i]; if (!it) return;
  it.precio = Math.max(0, Number(el.value) || 0);
  el.style.borderColor = it.costo && it.precio < it.costo ? 'var(--rojo)' : '';
  $('#imp-' + i).innerHTML = `<b>${money(it.qty * it.precio)}</b>`; renderTotals();
};
A.lineDel = el => { S.draft.items.splice(+el.dataset.idx, 1); renderLines(); renderTotals(); };
I.cotDesc = (el, e) => { if (e.type === 'input') { S.draft.descuento = Math.min(100, Math.max(0, Number(el.value) || 0)); clearTimeout(I._t); I._t = setTimeout(renderTotals, 400); } };
I.cotFleteModo = (el, e) => { if (e.type !== 'change') return; S.draft.flete = Object.assign({}, S.draft.flete, { modo: el.value }); renderTotals(); };
I.cotFleteManual = (el, e) => { if (e.type !== 'input') return; S.draft.flete.manual = Number(el.value) || 0; clearTimeout(I._t); I._t = setTimeout(renderTotals, 500); };
I.cotRecoge = (el, e) => { if (e.type !== 'change') return; S.draft.recoge = el.checked; renderTotals(); };
I.cotNotas = (el, e) => { S.draft.notas = el.value; };
A.cotVaciar = () => { if (confirm('¿Quitar todos los productos?')) { S.draft.items = []; render(); } };
A.cotNueva = () => { S.draft = newDraft(); render(); };
function saveDraft(silent) {
  const d = S.draft;
  if (!d.clienteId) { toast('Primero elige el cliente', 'err'); const i = $('#cot-cli'); if (i) i.focus(); return null; }
  if (!d.items.length) { toast('Agrega al menos un producto', 'err'); return null; }
  d.items = d.items.filter(it => Number(it.qty) > 0);
  const c = DB.get('clients', d.clienteId);
  const isNew = !d.id;
  if (isNew) {
    d.id = uid('q'); d.folio = nextFolio(); d.fecha = today();
    d.ejecutivoId = (c && c.ejecutivoId) || (isStaff() && S.user.rol === 'ejecutivo' ? S.user.id : null);
    d.historial = [{ fecha: today(), texto: isClient() ? 'Solicitud enviada por el cliente desde la app' : 'Cotización creada por ' + S.user.nombre }];
    if (isClient()) d.seguimiento = today();
  } else {
    d.historial = (d.historial || []).concat([{ fecha: today(), texto: 'Editada por ' + S.user.nombre }]);
  }
  stampTotals(d);
  DB.put('quotes', clone(d));
  if (isNew && isClient()) logActivity('solicitud', `${clientName(d.clienteId)} pidió cotización ${d.folio}`, d.id);
  invalidate();
  if (!silent) toast(isClient() ? 'Solicitud enviada a tu ejecutivo' : `Guardada ${d.folio}`, 'ok');
  return DB.get('quotes', d.id);
}
A.cotGuardar = () => {
  const q = saveDraft(); if (!q) return;
  if (isClient()) { S.draft = null; go('#/cotizaciones'); return; }
  S.draft = clone(q); render();
};
function markSent(q) {
  if (q.status === 'Borrador') {
    q.status = 'Enviada'; q.fechaEnvio = today(); q.seguimiento = addDays(today(), Number(DB.S.diasSeguimiento) || 2);
    q.historial.push({ fecha: today(), texto: 'Enviada al cliente' });
    DB.put('quotes', q); invalidate();
  }
}
A.cotPDF = () => { const q = isClient() ? previewQuote() : saveDraft(true); if (!q) return; makePDF(q).save(`Cotizacion-${q.folio || 'DPP'}.pdf`); };
A.cotImprimir = () => {
  const q = isClient() ? previewQuote() : saveDraft(true); if (!q) return;
  const doc = makePDF(q); doc.autoPrint(); window.open(doc.output('bloburl'), '_blank');
};
A.cotCorreo = () => { const q = isClient() ? previewQuote() : saveDraft(true); if (!q) return; sendQuote(q, 'correo'); };
A.cotWA = () => { const q = isClient() ? previewQuote() : saveDraft(true); if (!q) return; sendQuote(q, 'wa'); };
function previewQuote() { const d = clone(S.draft); if (!d.items.length) { toast('Agrega productos', 'err'); return null; } d.folio = d.folio || 'SOLICITUD'; d.fecha = d.fecha || today(); return d; }
async function sendQuote(q, via) {
  const c = DB.get('clients', q.clienteId) || {}, ex = DB.get('users', q.ejecutivoId) || {}, t = calcQuote(q);
  const doc = makePDF(q), name = `Cotizacion-${q.folio}.pdf`;
  const blob = doc.output('blob');
  const msg = `Estimado(a) ${c.nombre || ''}:\n\nLe comparto la cotización ${q.folio} de DPP por un total de ${money(t.total)} (IVA incluido), vigente ${q.vigencia || DB.S.vigencia} días.\n\nQuedo a sus órdenes para cualquier duda o para programar su entrega.\n\n${ex.nombre || DB.S.corto}\n${ex.tel || DB.S.telefonos}\n${DB.S.web}`;
  const file = new File([blob], name, { type: 'application/pdf' });
  if (via !== 'correo' || /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Cotización ${q.folio}`, text: msg });
        if (DB.get('quotes', q.id)) markSent(DB.get('quotes', q.id));
        return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  doc.save(name);
  if (via === 'correo') {
    location.href = `mailto:${encodeURIComponent(c.email || '')}?subject=${encodeURIComponent(`Cotización ${q.folio} · DPP`)}&body=${encodeURIComponent(msg + '\n\n(Adjunto el PDF de la cotización)')}`;
    toast('Se descargó el PDF: adjúntalo al correo que se abrió', 'ok');
  } else {
    window.open(`https://wa.me/${waPhone(c.tel)}?text=${encodeURIComponent(msg)}`, '_blank');
    toast('Se descargó el PDF: adjúntalo en el chat de WhatsApp', 'ok');
  }
  if (DB.get('quotes', q.id)) markSent(DB.get('quotes', q.id));
}
A.cliNuevoRapido = () => openClientForm(null, true);

/* =========================================================
   COTIZACIONES
   ========================================================= */
VIEWS.cotizaciones = () => {
  const tab = S.view.qTab || 'abiertas';
  let qs = myQuotes();
  const counts = {
    abiertas: qs.filter(isOpen).length, Solicitada: qs.filter(q => q.status === 'Solicitada').length, Enviada: qs.filter(q => q.status === 'Enviada').length,
    Negociación: qs.filter(q => q.status === 'Negociación').length, Ganada: qs.filter(q => q.status === 'Ganada').length, Perdida: qs.filter(q => q.status === 'Perdida').length, todas: qs.length
  };
  if (tab === 'abiertas') qs = qs.filter(isOpen); else if (tab !== 'todas') qs = qs.filter(q => q.status === tab);
  if (S.view.qExec) qs = qs.filter(q => q.ejecutivoId === S.view.qExec);
  const txt = norm(S.view.qTxt || '');
  if (txt) qs = qs.filter(q => norm(q.folio + ' ' + clientName(q.clienteId)).includes(txt));
  qs.sort((a, b) => tab === 'abiertas' ? quotePriority(b) - quotePriority(a) : (b.fecha || '').localeCompare(a.fecha || ''));
  const tabs = [['abiertas', 'Abiertas'], ['Solicitada', 'Solicitadas'], ['Enviada', 'Enviadas'], ['Negociación', 'Negociación'], ['Ganada', 'Ganadas'], ['Perdida', 'Perdidas'], ['todas', 'Todas']];
  const sum = qs.reduce((a, q) => a + (q.total || 0), 0);
  return `<div class="row between"><h1><i class="ico i-clipboard"></i> Cotizaciones</h1>${isStaff() ? '<button class="btn" data-a="go" data-h="#/cotizar/nuevo"><i class="ico i-bolt"></i> Nueva</button>' : ''}</div>
    <div class="tabs">${tabs.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-a="qTab" data-t="${k}">${t} (${counts[k]})</button>`).join('')}</div>
    <div class="row" style="margin-bottom:12px">
      <div class="grow"><input type="search" placeholder="Buscar folio o cliente" value="${esc(S.view.qTxt || '')}" data-i="qTxt"></div>
      ${isAdmin() ? `<select data-i="qExec" style="max-width:260px"><option value="">Todos los ejecutivos</option>${DB.all('users').filter(u => u.rol === 'ejecutivo').map(u => `<option value="${u.id}" ${S.view.qExec === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select>` : ''}
    </div>
    <p class="muted">${qs.length} cotizaciones · ${money0(sum)}</p>
    <div id="q-list">${qs.slice(0, 150).map(quoteRow).join('') || '<div class="empty">No hay cotizaciones aquí</div>'}</div>`;
};
A.qTab = el => { S.view.qTab = el.dataset.t; render(); };
I.qTxt = (el, e) => { if (e.type !== 'input') return; S.view.qTxt = el.value; clearTimeout(I._q); I._q = setTimeout(() => { render(); const i = $('[data-i=qTxt]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); };
I.qExec = (el, e) => { if (e.type !== 'change') return; S.view.qExec = el.value; render(); };

A.qOpen = el => openQuote(el.dataset.id);
function openQuote(id) {
  const q = DB.get('quotes', id); if (!q) return;
  const c = DB.get('clients', q.clienteId) || {}, t = calcQuote(q);
  const staff = isStaff();
  openModal(`
    <div class="row between"><h2>${esc(q.folio)} <span class="badge st-${q.status}">${q.status}</span></h2><button class="iconbtn" data-a="closeModal"><i class="ico i-x"></i></button></div>
    <div class="row between"><div><b>${esc(c.empresa || c.nombre)}</b><div class="small muted">${esc(c.nombre || '')} · ${esc(c.tel || '')}</div></div>
      <div class="right small muted">${fdate(q.fecha)} · ${esc(userName(q.ejecutivoId))}${q.seguimiento && isOpen(q) ? `<br>Seguimiento: <b style="color:${followOverdue(q) ? 'var(--rojo)' : 'inherit'}">${fdate(q.seguimiento)}</b>` : ''}</div></div>
    <div class="tablewrap" style="margin-top:10px"><table class="t"><thead><tr><th>Producto</th><th class="right">Cant.</th><th class="right">Importe</th></tr></thead>
      <tbody>${q.items.map(it => `<tr><td>${esc(it.nombre)}</td><td class="right nowrap">${fmt(it.qty, 2)} ${esc(it.unidad)}</td><td class="right">${money(it.qty * it.precio)}</td></tr>`).join('')}</tbody></table></div>
    <div class="row between" style="margin-top:8px"><span class="muted">Flete ${money(t.fleteCobrado)} · IVA ${money(t.iva)}</span><b style="font-size:1.3em">${money(t.total)}</b></div>
    ${staff ? `<div class="small muted">Utilidad ${money(t.utilidad)} · Margen ${fmt(t.margen, 1)}% · ${fmt(t.peso)} kg</div>` : ''}
    ${q.motivo ? `<p><b>Motivo de pérdida:</b> ${esc(q.motivo)}</p>` : ''}
    <div class="hr"></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
      <button class="btn sec" data-a="qPDF" data-id="${q.id}"><i class="ico i-file"></i> PDF</button>
      <button class="btn sec" data-a="qMail" data-id="${q.id}"><i class="ico i-mail"></i> Correo</button>
      <button class="btn wa" data-a="qWA" data-id="${q.id}"><i class="ico i-chat"></i> WhatsApp</button>
      ${staff ? `<button class="btn sec" data-a="qEdit" data-id="${q.id}"><i class="ico i-edit"></i> Editar</button>
      <button class="btn sec" data-a="qDup" data-id="${q.id}"><i class="ico i-copy"></i> Duplicar</button>
      ${c.tel ? `<a class="btn sec" href="tel:${digits(c.tel)}"><i class="ico i-phone"></i> Llamar</a>` : ''}` : ''}
    </div>
    ${staff && isOpen(q) ? `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px">
      <button class="btn naranja" data-a="qSeg" data-id="${q.id}"><i class="ico i-clock"></i> Registrar seguimiento</button>
      ${q.status !== 'Negociación' ? `<button class="btn sec" data-a="qStatus" data-s="Negociación" data-id="${q.id}"><i class="ico i-message"></i> En negociación</button>` : ''}
      <button class="btn verde" data-a="qWon" data-id="${q.id}"><i class="ico i-check"></i> ¡Ganada!</button>
      <button class="btn rojo" data-a="qLost" data-id="${q.id}"><i class="ico i-xcircle"></i> Perdida</button></div>` : ''}
    ${staff && q.status === 'Ganada' ? `<div class="row" style="margin-top:8px">
      <label class="row"><input type="checkbox" ${q.entregada ? 'checked' : ''} data-i="qFlag" data-f="entregada" data-id="${q.id}"> Entregada</label>
      <label class="row"><input type="checkbox" ${q.pagada ? 'checked' : ''} data-i="qFlag" data-f="pagada" data-id="${q.id}"> Pagada</label></div>` : ''}
    <h3 style="margin-top:16px">Historial</h3>
    <div class="small">${(q.historial || []).slice().reverse().map(h => `<div>• <b>${fdate(h.fecha)}</b> — ${esc(h.texto)}</div>`).join('')}</div>
    ${isAdmin() ? `<p class="right"><button class="btn sm rojo" data-a="qDel" data-id="${q.id}">Eliminar cotización</button></p>` : ''}
  `, true);
}
A.qPDF = el => { const q = DB.get('quotes', el.dataset.id); makePDF(q).save(`Cotizacion-${q.folio}.pdf`); };
A.qMail = el => sendQuote(DB.get('quotes', el.dataset.id), 'correo');
A.qWA = el => sendQuote(DB.get('quotes', el.dataset.id), 'wa');
A.qEdit = el => { S.draft = clone(DB.get('quotes', el.dataset.id)); closeModal(); go('#/cotizar'); };
A.qDup = el => {
  const q = clone(DB.get('quotes', el.dataset.id));
  const p = {}; DB.all('products').forEach(x => { p[x.id] = x; });
  q.items.forEach(it => { const x = p[it.pid]; if (x) { it.precio = x.precio; it.costo = x.costo; it.peso = x.peso; } });
  S.draft = Object.assign(newDraft(q.clienteId), { items: q.items, notas: q.notas, descuento: q.descuento });
  closeModal(); go('#/cotizar'); toast('Copia con precios actuales', 'ok');
};
A.qSeg = el => {
  const q = DB.get('quotes', el.dataset.id);
  openModal(`<h2>Registrar seguimiento · ${esc(q.folio)}</h2>
    <label class="f">¿Qué te dijo el cliente?<textarea id="sg-nota" autofocus placeholder="Ej.: Pide 3% más de descuento, decide el viernes"></textarea></label>
    <label class="f">Próximo seguimiento<input id="sg-fecha" type="date" value="${addDays(today(), Number(DB.S.diasSeguimiento) || 2)}"></label>
    <div class="row"><button class="btn verde" data-a="qSegSave" data-id="${q.id}">Guardar</button><button class="btn sec" data-a="qOpenBack" data-id="${q.id}">Cancelar</button></div>`);
};
A.qOpenBack = el => openQuote(el.dataset.id);
A.qSegSave = el => {
  const q = DB.get('quotes', el.dataset.id);
  q.seguimiento = $('#sg-fecha').value || addDays(today(), 2);
  q.historial.push({ fecha: today(), texto: `Seguimiento (${S.user.nombre}): ${$('#sg-nota').value.trim() || 'sin nota'} · próximo ${fdate(q.seguimiento)}` });
  if (q.status === 'Borrador' || q.status === 'Solicitada') { q.status = 'Enviada'; q.fechaEnvio = q.fechaEnvio || today(); }
  DB.put('quotes', q); invalidate(); toast('Seguimiento guardado', 'ok'); openQuote(q.id); refreshBehind();
};
A.qStatus = el => {
  const q = DB.get('quotes', el.dataset.id);
  q.status = el.dataset.s; q.historial.push({ fecha: today(), texto: 'Estado: ' + q.status });
  DB.put('quotes', q); invalidate(); openQuote(q.id); refreshBehind();
};
A.qWon = el => {
  const q = DB.get('quotes', el.dataset.id);
  q.status = 'Ganada'; q.fechaCierre = today(); q.entregada = false; q.pagada = false;
  q.historial.push({ fecha: today(), texto: 'Venta cerrada por ' + S.user.nombre });
  const c = DB.get('clients', q.clienteId); if (c && c.nuevo) { c.nuevo = false; DB.put('clients', c); }
  DB.put('quotes', q); invalidate(); toast('¡Venta cerrada!', 'ok'); openQuote(q.id); refreshBehind();
};
A.qLost = el => {
  const q = DB.get('quotes', el.dataset.id);
  openModal(`<h2>¿Por qué se perdió ${esc(q.folio)}?</h2>
    <div class="grid" style="gap:8px">${['Precio', 'Tiempo de entrega', 'Se fue con la competencia', 'Sin respuesta', 'Proyecto cancelado', 'No teníamos el material', 'Otro'].map(m => `<button class="btn sec block" data-a="qLostSave" data-id="${q.id}" data-m="${m}">${m}</button>`).join('')}</div>
    <p><button class="btn sm sec" data-a="qOpenBack" data-id="${q.id}">Cancelar</button></p>`);
};
A.qLostSave = el => {
  const q = DB.get('quotes', el.dataset.id);
  q.status = 'Perdida'; q.fechaCierre = today(); q.motivo = el.dataset.m;
  q.historial.push({ fecha: today(), texto: 'Perdida: ' + q.motivo });
  DB.put('quotes', q); invalidate(); openQuote(q.id); refreshBehind();
};
I.qFlag = (el, e) => { if (e.type !== 'change') return; const q = DB.get('quotes', el.dataset.id); q[el.dataset.f] = el.checked; DB.put('quotes', q); invalidate(); };
A.qDel = el => { if (!confirm('¿Eliminar esta cotización? No se puede deshacer.')) return; DB.del('quotes', el.dataset.id); invalidate(); closeModal(); render(); };
function refreshBehind() { const sy = window.scrollY; const m = $('#modal').innerHTML; render(); $('#modal').innerHTML = m; $('#modal').classList.remove('hidden'); window.scrollTo(0, sy); }

/* =========================================================
   CIERRES (presión a ejecutivos)
   ========================================================= */
VIEWS.cierres = () => {
  const mk = monthKey(today()), now = new Date();
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), dom = now.getDate();
  const execs = DB.all('users').filter(u => u.rol === 'ejecutivo' && u.activo !== false);
  const d90 = addDays(today(), -90);
  const rows = execs.map(u => {
    const qs = DB.all('quotes').filter(q => q.ejecutivoId === u.id);
    const won = qs.filter(q => q.status === 'Ganada' && monthKey(q.fechaCierre) === mk).reduce((a, q) => a + (q.base || 0), 0);
    const open = qs.filter(isOpen);
    const od = open.filter(followOverdue);
    const c90 = qs.filter(q => (q.status === 'Ganada' || q.status === 'Perdida') && (q.fechaCierre || '') >= d90);
    const rate = c90.length ? c90.filter(q => q.status === 'Ganada').length / c90.length * 100 : 0;
    const meta = Number(u.meta) || 0;
    const esperado = meta * dom / dim;
    const pct = meta ? won / meta * 100 : 0;
    const sem = !meta ? '' : won >= esperado ? 'verde' : won >= esperado * 0.7 ? 'naranja' : 'rojo';
    return { u, won, open, od, rate, meta, pct, sem, pipe: open.reduce((a, q) => a + (q.total || 0), 0), falta: Math.max(0, meta - won) };
  }).sort((a, b) => b.pct - a.pct);
  const mine = isAdmin() ? rows : rows.filter(r => r.u.id === S.user.id);
  const list = myQuotes().filter(isOpen).sort((a, b) => quotePriority(b) - quotePriority(a)).slice(0, 40);
  const semTxt = { verde: '<span class="dot" style="background:var(--verde)"></span> Va en tiempo', naranja: '<span class="dot" style="background:var(--naranja)"></span> Atrasado', rojo: '<span class="dot" style="background:var(--rojo)"></span> Muy atrasado' };
  return `<h1><i class="ico i-trend"></i> Cierres del mes</h1>
    <p class="muted">Día ${dom} de ${dim}. Para ir en tiempo, cada ejecutivo debería llevar el ${fmt(dom / dim * 100)}% de su meta.</p>
    <div class="grid g2">${mine.map((r, i) => `<div class="card">
      <div class="row"><span class="score ${r.sem === 'verde' ? 'A' : r.sem === 'rojo' ? 'C' : 'B'}">${initials(r.u.nombre)}</span>
        <div class="grow"><b style="font-size:1.1em">${isAdmin() ? `#${i + 1} ` : ''}${esc(r.u.nombre)}</b><div class="small">${semTxt[r.sem] || 'Sin meta'}</div></div>
        <div class="right"><b style="font-size:1.25em">${money0(r.won)}</b><div class="small muted">de ${money0(r.meta)}</div></div></div>
      <div class="bar ${r.sem}" style="margin:10px 0"><i style="width:${Math.min(100, r.pct)}%"></i></div>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:6px;text-align:center" >
        <div><div class="small muted">Le falta</div><b>${money0(r.falta)}</b></div>
        <div><div class="small muted">Abierto</div><b>${money0(r.pipe)}</b></div>
        <div><div class="small muted">Cierre 90d</div><b>${fmt(r.rate)}%</b></div>
        <div><div class="small muted">Vencidos</div><b style="color:${r.od.length ? 'var(--rojo)' : 'inherit'}">${r.od.length}</b></div></div>
      ${isAdmin() && r.u.tel ? `<a class="btn wa block" style="margin-top:10px" target="_blank" href="https://wa.me/${waPhone(r.u.tel)}?text=${encodeURIComponent(pushMsg(r))}"><i class="ico i-send"></i> Empujar por WhatsApp</a>` : ''}
    </div>`).join('')}</div>
    ${!isAdmin() ? `<div class="card" style="margin-top:14px"><h3><i class="ico i-trophy"></i> Ranking del equipo</h3>${rows.map((r, i) => `<div class="row" style="margin:6px 0"><b style="width:28px">${i + 1}</b><span class="grow">${esc(r.u.nombre)}${r.u.id === S.user.id ? ' (tú)' : ''}</span><div class="bar ${r.sem}" style="width:40%"><i style="width:${Math.min(100, r.pct)}%"></i></div><b style="width:60px" class="right">${fmt(r.pct)}%</b></div>`).join('')}</div>` : ''}
    <div class="card" style="margin-top:14px"><h2><i class="ico i-clock"></i> Cotizaciones que hay que cerrar YA</h2>
      <p class="small muted">Ordenadas por prioridad: monto, días sin seguimiento, vigencia por vencer y qué tan valioso es el cliente.</p>
      ${list.map(q => {
        const c = DB.get('clients', q.clienteId) || {}, od = followOverdue(q);
        const wa = `Hola ${c.nombre || ''}, le saluda ${userName(q.ejecutivoId)} de DPP. ¿Pudo revisar la cotización ${q.folio} por ${money0(q.total)}? Le puedo apartar el material y programar la entrega. ¿Le confirmo?`;
        return `<div class="list-item ${od ? 'alert' : expiresIn(q) <= 3 ? 'warn' : ''}">
          <div class="grow"><div class="row" style="gap:6px"><b>${esc(clientName(q.clienteId))}</b><span class="badge st-${q.status}">${q.status}</span>${od ? `<span class="badge rojo">${daysSince(q.seguimiento)} días sin seguimiento</span>` : ''}${expiresIn(q) < 0 ? '<span class="badge naranja">Vigencia vencida</span>' : expiresIn(q) <= 3 ? `<span class="badge naranja">Vence en ${expiresIn(q)} días</span>` : ''}</div>
            <div class="small muted">${esc(q.folio)} · ${money0(q.total)} · ${esc(userName(q.ejecutivoId))} · Prioridad ${quotePriority(q)}</div></div>
          <div class="row" style="gap:6px">
            ${c.tel ? `<a class="btn sm sec" href="tel:${digits(c.tel)}"><i class="ico i-phone"></i></a><a class="btn sm wa" target="_blank" href="https://wa.me/${waPhone(c.tel)}?text=${encodeURIComponent(wa)}"><i class="ico i-chat"></i></a>` : ''}
            <button class="btn sm verde" data-a="qWon" data-id="${q.id}"><i class="ico i-check"></i></button>
            <button class="btn sm" data-a="qOpen" data-id="${q.id}">Abrir</button></div></div>`;
      }).join('') || '<div class="empty">¡Nada pendiente!</div>'}
    </div>`;
};
function pushMsg(r) {
  const top = r.od.concat(r.open.filter(q => !followOverdue(q))).sort((a, b) => quotePriority(b) - quotePriority(a)).slice(0, 5);
  return `${r.u.nombre.split(' ')[0]}, vas al ${fmt(r.pct)}% de tu meta del mes (${money0(r.won)} de ${money0(r.meta)}). Te faltan ${money0(r.falta)}.\n` +
    (r.od.length ? `Tienes ${r.od.length} seguimientos vencidos. ` : '') + `Hoy cierra estas:\n` +
    top.map(q => `• ${q.folio} ${clientName(q.clienteId)} ${money0(q.total)}`).join('\n') + `\n¡Vamos con todo! `;
}

/* =========================================================
   CLIENTES (CRM)
   ========================================================= */
VIEWS.clientes = () => {
  const sc = scores(), v = S.view;
  let cs = myClients();
  if (v.cZona) cs = cs.filter(c => c.zonaId === v.cZona);
  if (v.cTier) cs = cs.filter(c => sc[c.id].tier === v.cTier);
  if (v.cExec) cs = cs.filter(c => c.ejecutivoId === v.cExec);
  if (v.cInd) cs = cs.filter(c => c.industriaId === v.cInd);
  const t = norm(v.cTxt || '');
  if (t) cs = cs.filter(c => norm(`${c.nombre} ${c.empresa} ${c.tel} ${c.email}`).includes(t));
  const sort = v.cSort || 'prioridad';
  const prio = c => sc[c.id].score + Math.min(30, sc[c.id].st.abierto / 20000) + (c.nuevo ? 25 : 0);
  cs.sort((a, b) => sort === 'score' ? sc[b.id].score - sc[a.id].score : sort === 'ventas' ? sc[b.id].st.v12 - sc[a.id].st.v12 : sort === 'nombre' ? (a.empresa || a.nombre).localeCompare(b.empresa || b.nombre) : prio(b) - prio(a));
  const nA = cs.filter(c => sc[c.id].tier === 'A').length;
  const opt = (arr, sel, lab) => `<option value="">${lab}</option>` + arr.map(x => `<option value="${x.id}" ${sel === x.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('');
  return `<div class="row between"><h1><i class="ico i-users"></i> Clientes</h1><button class="btn" data-a="cliNuevo">+ Nuevo cliente</button></div>
    <div class="grid g4" style="margin-bottom:12px">
      <input type="search" placeholder="Buscar nombre, empresa, teléfono" value="${esc(v.cTxt || '')}" data-i="cTxt">
      <select data-i="cFilt" data-k="cZona">${opt(DB.all('zones'), v.cZona, 'Todas las zonas')}</select>
      <select data-i="cFilt" data-k="cTier"><option value="">Todos los niveles</option>${['A', 'B', 'C'].map(x => `<option value="${x}" ${v.cTier === x ? 'selected' : ''}>${x} · ${TIER_TXT[x]}</option>`).join('')}</select>
      <select data-i="cFilt" data-k="cInd">${opt(DB.all('industries'), v.cInd, 'Todas las industrias')}</select>
      ${isAdmin() ? `<select data-i="cFilt" data-k="cExec">${opt(DB.all('users').filter(u => u.rol === 'ejecutivo'), v.cExec, 'Todos los ejecutivos')}</select>` : ''}
      <select data-i="cFilt" data-k="cSort">${[['prioridad', 'Ordenar: prioridad'], ['score', 'Ordenar: score'], ['ventas', 'Ordenar: ventas 12 meses'], ['nombre', 'Ordenar: nombre']].map(([k, l]) => `<option value="${k}" ${sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <p class="muted">${cs.length} clientes · ${nA} clave (A)</p>
    <div class="card tight tablewrap"><table class="t"><thead><tr><th>Score</th><th>Cliente</th><th>Zona</th><th>Ejecutivo</th><th class="right">Ventas 12m</th><th class="right">Abierto</th><th>Última compra</th></tr></thead><tbody>
    ${cs.map(c => { const s = sc[c.id]; return `<tr class="click" data-a="go" data-h="#/cliente/${c.id}">
      <td><span class="score ${s.tier}">${s.score}</span></td>
      <td><b>${esc(c.empresa || c.nombre)}</b> ${c.nuevo ? '<span class="badge rojo">NUEVO</span>' : ''}<div class="small muted">${esc(c.nombre)} · ${esc(industryName(c.industriaId))}</div></td>
      <td class="small"><span class="dot" style="background:${zoneColor(c.zonaId)}"></span> ${esc(zoneName(c.zonaId))}</td>
      <td class="small">${esc(userName(c.ejecutivoId))}</td>
      <td class="right">${money0(s.st.v12)}</td><td class="right">${s.st.abierto ? money0(s.st.abierto) : '—'}</td>
      <td class="small">${s.st.last ? fdate(s.st.last) : 'Nunca'}</td></tr>`; }).join('')}
    </tbody></table></div>`;
};
I.cTxt = (el, e) => { if (e.type !== 'input') return; S.view.cTxt = el.value; clearTimeout(I._c); I._c = setTimeout(() => { render(); const i = $('[data-i=cTxt]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); };
I.cFilt = (el, e) => { if (e.type !== 'change') return; S.view[el.dataset.k] = el.value; render(); };
A.cliNuevo = () => openClientForm(null, false);

function openClientForm(c, fromCot) {
  const isNew = !c;
  c = c || { id: uid('c'), alta: today(), zonaId: DB.all('zones')[0].id, industriaId: 'i3', potencial: 0, diasCredito: 0, diasPago: '', creditoLimite: 0, origen: 'captura' };
  const zonas = DB.all('zones').map(z => `<option value="${z.id}" ${c.zonaId === z.id ? 'selected' : ''}>${esc(z.nombre)}</option>`).join('');
  const inds = DB.all('industries').map(i => `<option value="${i.id}" ${c.industriaId === i.id ? 'selected' : ''}>${esc(i.nombre)}</option>`).join('');
  const execs = DB.all('users').filter(u => u.rol === 'ejecutivo').map(u => `<option value="${u.id}" ${c.ejecutivoId === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('');
  S.view.cliEdit = { c: clone(c), isNew, fromCot };
  openModal(`<div class="row between"><h2>${isNew ? 'Nuevo cliente' : 'Editar cliente'}</h2><button class="iconbtn" data-a="closeModal"><i class="ico i-x"></i></button></div>
    <div class="grid g2" style="gap:0 14px">
      <label class="f">Empresa<input id="cf-empresa" type="text" value="${esc(c.empresa)}" autofocus></label>
      <label class="f">Contacto<input id="cf-nombre" type="text" value="${esc(c.nombre)}"></label>
      <label class="f">Teléfono / WhatsApp<input id="cf-tel" type="tel" value="${esc(c.tel)}"></label>
      <label class="f">Correo<input id="cf-email" type="email" value="${esc(c.email)}"></label>
      <label class="f">Industria<select id="cf-ind">${inds}</select></label>
      <label class="f">RFC<input id="cf-rfc" type="text" value="${esc(c.rfc)}"></label>
      <label class="f" style="grid-column:1/-1">Dirección<div class="row"><input id="cf-dir" class="grow" type="text" value="${esc(c.direccion)}" style="flex:1"><button class="btn sec" data-a="cfGeo"><i class="ico i-pin"></i> Ubicar</button></div></label>
      <label class="f">Zona<select id="cf-zona">${zonas}</select></label>
      <label class="f">Latitud, longitud<input id="cf-ll" type="text" value="${c.lat != null ? c.lat + ', ' + c.lng : ''}" placeholder="19.43, -99.13"></label>
      <label class="f">Compra potencial mensual ($)<input id="cf-pot" type="number" value="${c.potencial || 0}"></label>
      <label class="f">Ejecutivo<select id="cf-exec" ${isAdmin() ? '' : 'disabled'}><option value="">Asignar automático por zona</option>${execs}</select></label>
      <label class="f">Días de crédito (0 = contado)<input id="cf-dc" type="number" value="${c.diasCredito || 0}"></label>
      <label class="f">Días reales que tarda en pagar<input id="cf-dp" type="number" value="${c.diasPago ?? ''}"></label>
      ${isAdmin() ? `<label class="f">Límite de crédito ($)<input id="cf-lim" type="number" value="${c.creditoLimite || 0}"></label>` : ''}
      <label class="f">NIP del portal de cliente<input id="cf-pin" type="text" inputmode="numeric" value="${esc(c.pin || '')}" placeholder="Opcional"></label>
      <label class="f" style="grid-column:1/-1">Notas<textarea id="cf-notas">${esc(c.notas)}</textarea></label>
    </div>
    <p id="cf-geo" class="small muted"></p>
    <div class="row"><button class="btn verde" data-a="cfSave">Guardar</button><button class="btn sec" data-a="closeModal">Cancelar</button>
    ${!isNew && isAdmin() ? '<button class="btn rojo sm" style="margin-left:auto" data-a="cfDel">Eliminar</button>' : ''}</div>`, true);
}
A.cfGeo = async () => {
  const dir = $('#cf-dir').value.trim(); if (!dir) return toast('Escribe la dirección', 'err');
  $('#cf-geo').textContent = 'Buscando en el mapa…';
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=mx&q=${encodeURIComponent(dir + (/cdmx|mexico|méxico|edo|estado/i.test(dir) ? '' : ', Ciudad de México'))}`, { headers: { 'Accept-Language': 'es' } });
    const j = await r.json();
    if (!j.length) { $('#cf-geo').textContent = 'No se encontró. Escribe colonia y alcaldía, o pon las coordenadas.'; return; }
    const lat = Number(j[0].lat), lng = Number(j[0].lon);
    $('#cf-ll').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const z = zoneFor(lat, lng); if (z) $('#cf-zona').value = z.id;
    $('#cf-geo').textContent = '' + j[0].display_name;
  } catch (e) { $('#cf-geo').textContent = 'Sin conexión al buscador de direcciones.'; }
};
A.cfSave = () => {
  const { c, isNew, fromCot } = S.view.cliEdit;
  const v = id => ($(id) || {}).value;
  c.empresa = v('#cf-empresa').trim(); c.nombre = v('#cf-nombre').trim(); c.tel = digits(v('#cf-tel')); c.email = v('#cf-email').trim();
  if (!c.empresa && !c.nombre) return toast('Escribe empresa o contacto', 'err');
  c.industriaId = v('#cf-ind'); c.rfc = v('#cf-rfc').trim(); c.direccion = v('#cf-dir').trim(); c.zonaId = v('#cf-zona');
  const ll = (v('#cf-ll') || '').split(',').map(Number);
  const z = DB.get('zones', c.zonaId);
  if (ll.length === 2 && ll.every(isFinite) && ll[0]) { c.lat = ll[0]; c.lng = ll[1]; }
  else if (c.lat == null && z) { c.lat = z.lat + (Math.random() - 0.5) * 0.01; c.lng = z.lng + (Math.random() - 0.5) * 0.01; }
  c.potencial = Number(v('#cf-pot')) || 0; c.diasCredito = Number(v('#cf-dc')) || 0; c.diasPago = v('#cf-dp') === '' ? '' : Number(v('#cf-dp'));
  if (isAdmin()) c.creditoLimite = Number(v('#cf-lim')) || 0;
  c.pin = v('#cf-pin').trim(); c.notas = v('#cf-notas');
  if (isAdmin() && v('#cf-exec')) c.ejecutivoId = v('#cf-exec');
  if (!c.ejecutivoId) c.ejecutivoId = S.user.rol === 'ejecutivo' ? S.user.id : autoAssign(c.zonaId);
  DB.put('clients', c); invalidate();
  if (isNew) logActivity('cliente', `Cliente dado de alta: ${c.empresa || c.nombre}`, c.id);
  closeModal(); toast('Cliente guardado', 'ok');
  if (fromCot && S.draft) { S.draft.clienteId = c.id; }
  render();
};
A.cfDel = () => {
  const { c } = S.view.cliEdit;
  if (DB.all('quotes').some(q => q.clienteId === c.id) && !confirm('Este cliente tiene cotizaciones. ¿Eliminar de todos modos?')) return;
  if (!confirm('¿Eliminar cliente?')) return;
  DB.del('clients', c.id); invalidate(); closeModal(); go('#/clientes');
};

VIEWS.cliente = (args) => {
  const c = DB.get('clients', args[0]);
  if (!c || (!isAdmin() && c.ejecutivoId !== S.user.id && !isAdmin())) return '<div class="card">Cliente no encontrado o asignado a otro ejecutivo.</div>';
  if (c.nuevo && S.user.id === c.ejecutivoId) { c.nuevo = false; DB.put('clients', c); }
  const s = scoreClient(c), cr = creditSuggest(c);
  const qs = DB.all('quotes').filter(q => q.clienteId === c.id).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const acts = DB.all('activity').filter(a => a.ref === c.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 20);
  const wa = `https://wa.me/${waPhone(c.tel)}`;
  const html = `
    <p><a href="#/clientes">← Clientes</a></p>
    <div class="card"><div class="row">
      <span class="score ${s.tier}" style="width:70px;height:70px;font-size:1.4em">${s.score}</span>
      <div class="grow"><h1 style="margin:0">${esc(c.empresa || c.nombre)}</h1>
        <div class="muted">${esc(c.nombre)} · ${esc(industryName(c.industriaId))} · <span class="badge ${s.tier}">${s.tier} · ${TIER_TXT[s.tier]}</span></div>
        <div class="small muted"><span class="dot" style="background:${zoneColor(c.zonaId)}"></span> ${esc(zoneName(c.zonaId))} · ${fmt(kmFromBodega(c), 1)} km de bodega · Ejecutivo: <b>${esc(userName(c.ejecutivoId))}</b> · Cliente desde ${fdate(c.alta)}</div></div></div>
      <div class="row" style="margin-top:12px">
        <button class="btn" data-a="cliCotizar" data-id="${c.id}"><i class="ico i-bolt"></i> Cotizar</button>
        ${c.tel ? `<a class="btn wa" target="_blank" href="${wa}"><i class="ico i-chat"></i> WhatsApp</a><a class="btn sec" href="tel:${digits(c.tel)}"><i class="ico i-phone"></i> ${esc(c.tel)}</a>` : ''}
        ${c.email ? `<a class="btn sec" href="mailto:${esc(c.email)}"><i class="ico i-mail"></i> Correo</a>` : ''}
        <button class="btn sec" data-a="cliEdit" data-id="${c.id}"><i class="ico i-edit"></i> Editar</button>
      </div></div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>¿Por qué este score?</h3>
        ${Object.keys(s.parts).map(k => `<div class="small row between"><span>${k}</span><b>${fmt(s.parts[k], 1)} / ${s.max[k]}</b></div><div class="bar" style="height:8px;margin-bottom:6px"><i style="width:${s.parts[k] / s.max[k] * 100}%"></i></div>`).join('')}
        <div class="small muted">Ventas 12m: ${money0(s.st.v12)} · ${s.st.n12} pedidos · Última: ${s.st.last ? fdate(s.st.last) : 'nunca'}</div></div>
      <div class="card"><h3><i class="ico i-card"></i> Crédito</h3>
        <div class="row between"><span>Límite actual</span><b>${money0(cr.limite)}</b></div>
        <div class="row between"><span>Usado (sin pagar)</span><b>${money0(cr.usado)}</b></div>
        <div class="row between"><span>Disponible</span><b style="color:${cr.disponible < 0 ? 'var(--rojo)' : 'var(--verde)'}">${money0(cr.disponible)}</b></div>
        <div class="hr"></div>
        <div class="row between"><span>Crédito sugerido</span><b style="font-size:1.3em;color:var(--azul)">${money0(cr.sugerido)}</b></div>
        <div class="small muted">Base mensual ${money0(cr.base)} (compra prom. 6m ${money0(cr.prom)} o 40% del potencial ${money0(cr.pot)})
          × plazo ${fmt(cr.plazo, 2)} × nivel ${cr.tier} (${cr.mult}) × pago puntual (${cr.penal})${cr.tope ? ` · Tope ${money0(cr.tope)} por tener menos de 6 meses` : ''}</div>
        ${isAdmin() ? `<button class="btn sm sec" style="margin-top:8px" data-a="cliCredito" data-id="${c.id}" data-v="${cr.sugerido}">Aplicar sugerido</button>` : ''}</div>
      <div class="card"><h3><i class="ico i-pin"></i> Ubicación</h3><div id="cli-map" style="height:220px;border-radius:10px"></div><div class="small muted" style="margin-top:6px">${esc(c.direccion || '')}</div></div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card"><h3>Cotizaciones (${qs.length})</h3>${qs.slice(0, 15).map(quoteRow).join('') || '<div class="empty">Sin cotizaciones</div>'}</div>
      <div class="card"><h3>Bitácora</h3>
        <div class="row"><input id="cli-nota" class="grow" type="text" placeholder="Ej.: Visité la obra, piden 400 hojas en marzo" style="flex:1"><button class="btn" data-a="cliNota" data-id="${c.id}">Anotar</button></div>
        <div class="small" style="margin-top:10px">${acts.map(a => `<div style="margin-bottom:6px">• <b>${new Date(a.fecha).toLocaleDateString('es-MX')}</b> ${esc(a.texto)} <span class="muted">${a.userId ? '— ' + esc(userName(a.userId)) : ''}</span></div>`).join('') || '<span class="muted">Sin notas</span>'}</div>
        ${c.notas ? `<p class="small"><b>Notas:</b> ${esc(c.notas)}</p>` : ''}</div>
    </div>`;
  return {
    html, after: () => {
      if (!window.L || c.lat == null) return;
      S.map = L.map('cli-map', { zoomControl: false }).setView([c.lat, c.lng], 14);
      tiles(S.map); L.marker([c.lat, c.lng]).addTo(S.map);
    }
  };
};
A.cliCotizar = el => { S.draft = newDraft(el.dataset.id); go('#/cotizar'); };
A.cliEdit = el => openClientForm(DB.get('clients', el.dataset.id), false);
A.cliCredito = el => { const c = DB.get('clients', el.dataset.id); c.creditoLimite = Number(el.dataset.v); DB.put('clients', c); logActivity('credito', `Crédito ajustado a ${money0(c.creditoLimite)}`, c.id); toast('Crédito actualizado', 'ok'); render(); };
A.cliNota = el => { const t = $('#cli-nota').value.trim(); if (!t) return; logActivity('nota', t, el.dataset.id); render(); };

/* =========================================================
   MAPA
   ========================================================= */
function tiles(map) {
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
}
const TIER_COLOR = { A: '#E5A100', B: '#0A5A9C', C: '#8A95A5' };
VIEWS.mapa = () => {
  const v = S.view, sc = scores();
  let cs = myClients().filter(c => c.lat != null);
  if (v.mExec) cs = cs.filter(c => c.ejecutivoId === v.mExec);
  if (v.mTier) cs = cs.filter(c => sc[c.id].tier === v.mTier);
  const zonas = DB.all('zones').map(z => {
    const zc = cs.filter(c => c.zonaId === z.id);
    return { z, n: zc.length, a: zc.filter(c => sc[c.id].tier === 'A').length, v12: zc.reduce((s, c) => s + sc[c.id].st.v12, 0), ab: zc.reduce((s, c) => s + sc[c.id].st.abierto, 0), avg: zc.length ? zc.reduce((s, c) => s + sc[c.id].score, 0) / zc.length : 0 };
  }).sort((a, b) => b.v12 - a.v12);
  const maxV = Math.max(1, ...zonas.map(z => z.v12));
  const html = `<h1><i class="ico i-map"></i> Mapa de clientes por zona</h1>
    <div class="row" style="margin-bottom:10px">
      ${isAdmin() ? `<select data-i="mFilt" data-k="mExec" style="max-width:240px"><option value="">Todos los ejecutivos</option>${DB.all('users').filter(u => u.rol === 'ejecutivo').map(u => `<option value="${u.id}" ${v.mExec === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select>` : ''}
      <select data-i="mFilt" data-k="mTier" style="max-width:240px"><option value="">Todos los niveles</option>${['A', 'B', 'C'].map(x => `<option value="${x}" ${v.mTier === x ? 'selected' : ''}>${x} · ${TIER_TXT[x]}</option>`).join('')}</select>
      <span class="small"><span class="dot" style="background:${TIER_COLOR.A}"></span> A clave &nbsp; <span class="dot" style="background:${TIER_COLOR.B}"></span> B &nbsp; <span class="dot" style="background:${TIER_COLOR.C}"></span> C &nbsp; <i class="ico i-warehouse"></i> Bodega · Tamaño = score</span>
    </div>
    <div id="map" class="map"></div>
    <div class="card" style="margin-top:14px"><h2><i class="ico i-bar"></i> Valor por zona</h2><div class="tablewrap"><table class="t"><thead><tr><th>Zona</th><th class="right">Clientes</th><th class="right">Clave (A)</th><th class="right">Score prom.</th><th class="right">Ventas 12m</th><th class="right">Abierto</th><th style="width:25%"></th></tr></thead><tbody>
      ${zonas.map(r => `<tr><td><span class="dot" style="background:${r.z.color}"></span> ${esc(r.z.nombre)}</td><td class="right">${r.n}</td><td class="right">${r.a}</td><td class="right">${fmt(r.avg)}</td><td class="right">${money0(r.v12)}</td><td class="right">${money0(r.ab)}</td><td><div class="bar"><i style="width:${r.v12 / maxV * 100}%;background:${r.z.color}"></i></div></td></tr>`).join('')}
    </tbody></table></div></div>`;
  return {
    html, after: () => {
      if (!window.L) { $('#map').innerHTML = '<div class="empty">Se necesita internet para ver el mapa</div>'; return; }
      const Ss = DB.S;
      S.map = L.map('map').setView([19.43, -99.14], 11);
      tiles(S.map);
      DB.all('zones').forEach(z => L.circle([z.lat, z.lng], { radius: 3500, color: z.color, weight: 1, fillOpacity: 0.06 }).addTo(S.map).bindTooltip(z.nombre));
      L.marker([Ss.bodegaLat, Ss.bodegaLng], { icon: L.divIcon({ className: '', html: '<div class="stopnum bodega"><i class="ico i-warehouse"></i></div>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(S.map).bindPopup('<b>Bodega DPP</b><br>' + esc(Ss.direccion));
      const pts = [];
      cs.forEach(c => {
        const s = sc[c.id];
        pts.push([c.lat, c.lng]);
        L.circleMarker([c.lat, c.lng], { radius: 6 + s.score / 9, color: zoneColor(c.zonaId), weight: 3, fillColor: TIER_COLOR[s.tier], fillOpacity: 0.9 }).addTo(S.map)
          .bindPopup(`<b>${esc(c.empresa || c.nombre)}</b><br>${esc(c.nombre)}<br>Score <b>${s.score}</b> (${s.tier} · ${TIER_TXT[s.tier]})<br>${esc(zoneName(c.zonaId))}<br>Ventas 12m: ${money0(s.st.v12)}<br>Ejecutivo: ${esc(userName(c.ejecutivoId))}<br>
            <a href="#/cliente/${c.id}">Ver cliente</a> · <a href="https://wa.me/${waPhone(c.tel)}" target="_blank">WhatsApp</a>`);
      });
      if (pts.length) S.map.fitBounds(pts.concat([[Ss.bodegaLat, Ss.bodegaLng]]), { padding: [30, 30], animate: false });
    }
  };
};
I.mFilt = (el, e) => { if (e.type !== 'change') return; S.view[el.dataset.k] = el.value; render(); };

/* =========================================================
   RUTAS
   ========================================================= */
VIEWS.rutas = () => {
  const v = S.view, sc = scores();
  const modo = v.rModo || 'entregas';
  v.rSel = v.rSel || {};
  let cands;
  if (modo === 'entregas') {
    cands = myQuotes().filter(q => q.status === 'Ganada' && !q.entregada).map(q => {
      const c = DB.get('clients', q.clienteId); if (!c || c.lat == null) return null;
      return { key: q.id, lat: c.lat, lng: c.lng, zonaId: c.zonaId, titulo: clientName(q.clienteId), sub: `${q.folio} · ${fmt(q.peso)} kg · ${money0(q.total)}`, peso: q.peso || 0, quoteId: q.id, tel: c.tel, dir: c.direccion };
    }).filter(Boolean);
  } else {
    cands = myClients().filter(c => c.lat != null).map(c => ({ key: c.id, lat: c.lat, lng: c.lng, zonaId: c.zonaId, titulo: c.empresa || c.nombre, sub: `Score ${sc[c.id].score} · ${TIER_TXT[sc[c.id].tier]}`, peso: 0, score: sc[c.id].score, tel: c.tel, dir: c.direccion }))
      .sort((a, b) => b.score - a.score);
  }
  if (v.rZona) cands = cands.filter(x => x.zonaId === v.rZona);
  const byZone = {};
  cands.forEach(x => { (byZone[x.zonaId] = byZone[x.zonaId] || []).push(x); });
  const selected = cands.filter(x => v.rSel[x.key]);
  const route = v.rRoute;
  const veh = DB.all('vehicles').filter(x => x.activo !== false);
  const html = `<h1><i class="ico i-truck"></i> Diseñador de rutas</h1>
    <div class="tabs"><button class="${modo === 'entregas' ? 'on' : ''}" data-a="rModo" data-m="entregas"><i class="ico i-box"></i> Entregas pendientes</button><button class="${modo === 'visitas' ? 'on' : ''}" data-a="rModo" data-m="visitas"><i class="ico i-message"></i> Visitas a clientes</button></div>
    <div class="grid g2">
      <div>
        <div class="card tight">
          <div class="row">
            <select data-i="rZona" style="flex:1"><option value="">Todas las zonas</option>${DB.all('zones').map(z => `<option value="${z.id}" ${v.rZona === z.id ? 'selected' : ''}>${esc(z.nombre)} (${(byZone[z.id] || []).length})</option>`).join('')}</select>
            <select data-i="rVeh" style="flex:1"><option value="">Vehículo automático</option>${veh.map(x => `<option value="${x.id}" ${v.rVeh === x.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
            <input type="time" value="${v.rHora || '08:00'}" data-i="rHora" style="width:130px;min-height:52px;border:2px solid var(--linea);border-radius:10px;padding:8px">
          </div>
          <div class="row" style="margin-top:10px">
            <button class="btn sm sec" data-a="rTodos"><i class="ico i-checksquare"></i> Todos los de la lista</button>
            <button class="btn sm sec" data-a="rNinguno">Limpiar</button>
            ${modo === 'entregas' ? '<button class="btn sm naranja" data-a="rPorZona"><i class="ico i-compass"></i> Armar una ruta por zona</button>' : ''}
          </div>
        </div>
        <div class="card tight" style="margin-top:10px;max-height:460px;overflow-y:auto">
          ${cands.length ? cands.map(x => `<label class="list-item" style="cursor:pointer;margin-bottom:6px"><input type="checkbox" style="width:24px;height:24px" ${v.rSel[x.key] ? 'checked' : ''} data-i="rChk" data-k="${x.key}">
            <span class="dot" style="background:${zoneColor(x.zonaId)}"></span><div class="grow"><b>${esc(x.titulo)}</b><div class="small muted">${esc(x.sub)} · ${esc(zoneName(x.zonaId))}</div></div></label>`).join('') : `<div class="empty">${modo === 'entregas' ? 'No hay entregas pendientes. Las ventas ganadas sin marcar "entregada" aparecen aquí.' : 'Sin clientes con ubicación'}</div>`}
        </div>
        <button class="btn xl block verde" style="margin-top:10px" data-a="rOpt" ${selected.length ? '' : 'disabled'}><i class="ico i-bolt"></i> Optimizar ruta (${selected.length} paradas)</button>
        <div id="r-zonas"></div>
      </div>
      <div>
        <div id="map" class="map"></div>
        <div id="r-res">${route ? routeTable(route) : '<div class="card" style="margin-top:10px"><div class="empty">Marca las paradas y presiona <b>Optimizar ruta</b>. La ruta sale y regresa a la bodega.</div></div>'}</div>
      </div>
    </div>`;
  return { html, after: () => drawRouteMap(route, cands) };
};
function routeTable(rt) {
  const Ss = DB.S;
  let t = rt.hora || '08:00', [hh, mm] = t.split(':').map(Number), mins = hh * 60 + mm;
  const rows = rt.order.map((p, i) => {
    mins += rt.legs[i] / (Number(Ss.velocidad) || 20) * 60;
    const eta = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.round(mins % 60)).padStart(2, '0')}`;
    mins += Number(Ss.minParada) || 25;
    return `<tr><td><b>${i + 1}</b></td><td><b>${esc(p.titulo)}</b><div class="small muted">${esc(p.dir || zoneName(p.zonaId))}</div></td><td class="right">${fmt(rt.legs[i], 1)}</td><td>${eta}</td>${rt.peso ? `<td class="right">${fmt(p.peso)}</td>` : ''}</tr>`;
  }).join('');
  mins += rt.back / (Number(Ss.velocidad) || 20) * 60;
  const fin = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.round(mins % 60)).padStart(2, '0')}`;
  const v = rt.veh;
  const over = v && rt.peso > v.capacidad;
  return `<div class="card" style="margin-top:10px">
    <div class="grid g4" style="gap:8px">
      <div class="kpi"><div class="l">Distancia</div><div class="v">${fmt(rt.total, 1)} km</div></div>
      <div class="kpi"><div class="l">Regreso aprox.</div><div class="v">${fin}</div></div>
      <div class="kpi"><div class="l">Costo de la ruta</div><div class="v">${money0(rt.costo)}</div><div class="small muted">${v ? esc(v.nombre) : ''}</div></div>
      ${rt.peso ? `<div class="kpi ${over ? 'alerta' : ''}"><div class="l">Carga</div><div class="v">${fmt(rt.peso)} kg</div><div class="small muted">${over ? `<i class="ico i-alert"></i> Excede ${fmt(v.capacidad)} kg: se necesitan ${Math.ceil(rt.peso / v.capacidad)} viajes` : 'Cap. ' + (v ? fmt(v.capacidad) : '') + ' kg'}</div></div>` : ''}
    </div>
    <div class="tablewrap" style="margin-top:10px"><table class="t"><thead><tr><th>#</th><th>Parada</th><th class="right">km</th><th>Llega</th>${rt.peso ? '<th class="right">kg</th>' : ''}</tr></thead><tbody>
      <tr><td><i class="ico i-warehouse"></i></td><td>Salida de bodega</td><td></td><td>${esc(rt.hora)}</td>${rt.peso ? '<td></td>' : ''}</tr>${rows}
      <tr><td><i class="ico i-warehouse"></i></td><td>Regreso a bodega</td><td class="right">${fmt(rt.back, 1)}</td><td>${fin}</td>${rt.peso ? '<td></td>' : ''}</tr></tbody></table></div>
    <p class="small muted">Distancias aproximadas (línea recta × factor ${Ss.factorCarretera}). Google Maps calcula el tráfico real.</p>
    <div class="row">${gmapsLinks(rt.order).map((l, i, a) => `<a class="btn" target="_blank" href="${l}"><i class="ico i-nav"></i> Google Maps${a.length > 1 ? ' ' + (i + 1) + '/' + a.length : ''}</a>`).join('')}
      <button class="btn wa" data-a="rWA"><i class="ico i-chat"></i> Mandar al chofer</button>
      <button class="btn sec" data-a="rPrint"><i class="ico i-printer"></i> Hoja de ruta</button>
      ${rt.order.some(p => p.quoteId) ? '<button class="btn verde" data-a="rEntregadas"><i class="ico i-check"></i> Marcar entregadas</button>' : ''}</div></div>`;
}
function drawRouteMap(rt, cands) {
  if (!window.L) { $('#map').innerHTML = '<div class="empty">Se necesita internet para ver el mapa</div>'; return; }
  const Ss = DB.S;
  S.map = L.map('map').setView([Ss.bodegaLat, Ss.bodegaLng], 11);
  tiles(S.map);
  const bod = [Ss.bodegaLat, Ss.bodegaLng];
  L.marker(bod, { icon: L.divIcon({ className: '', html: '<div class="stopnum bodega"><i class="ico i-warehouse"></i></div>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(S.map);
  const pts = [bod];
  if (rt) {
    const line = [bod];
    rt.order.forEach((p, i) => {
      line.push([p.lat, p.lng]); pts.push([p.lat, p.lng]);
      L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="stopnum" style="background:${zoneColor(p.zonaId)}">${i + 1}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(S.map).bindPopup(`<b>${i + 1}. ${esc(p.titulo)}</b><br>${esc(p.sub)}`);
    });
    line.push(bod);
    L.polyline(line, { color: '#0A5A9C', weight: 4, opacity: 0.8, dashArray: '8 6' }).addTo(S.map);
  } else {
    cands.forEach(x => { pts.push([x.lat, x.lng]); L.circleMarker([x.lat, x.lng], { radius: 7, color: zoneColor(x.zonaId), fillOpacity: S.view.rSel[x.key] ? 0.9 : 0.25 }).addTo(S.map).bindTooltip(x.titulo); });
  }
  if (pts.length > 1) S.map.fitBounds(pts, { padding: [30, 30], animate: false });
}
A.rModo = el => { S.view.rModo = el.dataset.m; S.view.rSel = {}; S.view.rRoute = null; render(); };
I.rZona = (el, e) => { if (e.type !== 'change') return; S.view.rZona = el.value; S.view.rRoute = null; render(); };
I.rVeh = (el, e) => { if (e.type !== 'change') return; S.view.rVeh = el.value; };
I.rHora = (el, e) => { S.view.rHora = el.value; };
I.rChk = (el, e) => { if (e.type !== 'change') return; S.view.rSel[el.dataset.k] = el.checked; const b = $('[data-a=rOpt]'); const n = Object.values(S.view.rSel).filter(Boolean).length; if (b) { b.disabled = !n; b.innerHTML = `<i class="ico i-bolt"></i> Optimizar ruta (${n} paradas)`; } };
A.rTodos = () => { $$('[data-i=rChk]').forEach(c => { S.view.rSel[c.dataset.k] = true; }); render(); };
A.rNinguno = () => { S.view.rSel = {}; S.view.rRoute = null; render(); };
function currentCands() {
  // reconstruye la lista visible para optimizar
  const v = S.view, sc = scores();
  const keys = Object.keys(v.rSel).filter(k => v.rSel[k]);
  return keys.map(k => {
    const q = DB.get('quotes', k);
    if (q) { const c = DB.get('clients', q.clienteId); return c && c.lat != null ? { key: k, lat: c.lat, lng: c.lng, zonaId: c.zonaId, titulo: clientName(q.clienteId), sub: `${q.folio} · ${fmt(q.peso)} kg`, peso: q.peso || 0, quoteId: q.id, tel: c.tel, dir: c.direccion } : null; }
    const c = DB.get('clients', k);
    return c && c.lat != null ? { key: k, lat: c.lat, lng: c.lng, zonaId: c.zonaId, titulo: c.empresa || c.nombre, sub: `Score ${sc[c.id].score}`, peso: 0, tel: c.tel, dir: c.direccion } : null;
  }).filter(Boolean);
}
function buildRoute(stops) {
  const o = optimizeRoute(stops);
  const peso = stops.reduce((a, s) => a + (s.peso || 0), 0);
  let veh = DB.get('vehicles', S.view.rVeh);
  if (!veh) {
    const vs = DB.all('vehicles').filter(x => x.activo !== false).sort((a, b) => a.capacidad - b.capacidad);
    veh = vs.find(x => x.capacidad >= peso) || vs[vs.length - 1];
  }
  const costo = veh ? Number(veh.salida) + o.total * Number(veh.costoKm) + (peso / 1000) * (Number(DB.S.maniobraTon) || 0) : 0;
  return Object.assign(o, { peso, veh, costo, hora: S.view.rHora || '08:00' });
}
A.rOpt = () => {
  const stops = currentCands();
  if (!stops.length) return toast('Marca al menos una parada', 'err');
  S.view.rRoute = buildRoute(stops);
  render();
  setTimeout(() => { const r = $('#r-res'); if (r && window.innerWidth < 900) r.scrollIntoView({ behavior: 'smooth' }); }, 100);
};
A.rPorZona = () => {
  const pend = myQuotes().filter(q => q.status === 'Ganada' && !q.entregada);
  const groups = {};
  pend.forEach(q => { const c = DB.get('clients', q.clienteId); if (c && c.lat != null) (groups[c.zonaId] = groups[c.zonaId] || []).push(q.id); });
  const rows = Object.keys(groups).map(z => {
    const prev = S.view.rSel; S.view.rSel = {}; groups[z].forEach(k => { S.view.rSel[k] = true; });
    const r = buildRoute(currentCands()); S.view.rSel = prev;
    return { z, ids: groups[z], r };
  }).sort((a, b) => b.r.peso - a.r.peso);
  $('#r-zonas').innerHTML = `<div class="card" style="margin-top:10px"><h3>Rutas sugeridas por zona</h3>${rows.map(x => `<div class="list-item"><span class="dot" style="background:${zoneColor(x.z)}"></span><div class="grow"><b>${esc(zoneName(x.z))}</b><div class="small muted">${x.ids.length} entregas · ${fmt(x.r.peso)} kg · ${fmt(x.r.total, 1)} km · ${x.r.veh ? esc(x.r.veh.nombre) : ''} · ${money0(x.r.costo)}</div></div><button class="btn sm" data-a="rCargarZona" data-z="${x.z}" data-ids="${x.ids.join(',')}">Ver</button></div>`).join('') || '<div class="empty">Sin entregas pendientes</div>'}</div>`;
};
A.rCargarZona = el => { S.view.rSel = {}; el.dataset.ids.split(',').forEach(k => { S.view.rSel[k] = true; }); S.view.rZona = el.dataset.z; S.view.rRoute = buildRoute(currentCands()); render(); };
A.rWA = () => {
  const rt = S.view.rRoute; if (!rt) return;
  const txt = `Ruta DPP ${fdate(today())} · ${rt.veh ? rt.veh.nombre : ''}\nSalida ${rt.hora} de bodega (${DB.S.direccion})\n\n` +
    rt.order.map((p, i) => `${i + 1}. ${p.titulo}${p.dir ? ' — ' + p.dir : ''}${p.tel ? ' · Tel ' + p.tel : ''}\n   https://maps.google.com/?q=${p.lat},${p.lng}`).join('\n') +
    `\n\nTotal ≈ ${fmt(rt.total, 1)} km${rt.peso ? ' · ' + fmt(rt.peso) + ' kg' : ''}\nRuta completa: ${gmapsLinks(rt.order)[0]}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
};
A.rPrint = () => window.print();
A.rEntregadas = () => {
  const rt = S.view.rRoute; if (!rt || !confirm('¿Marcar todas las entregas de esta ruta como entregadas?')) return;
  rt.order.forEach(p => { if (p.quoteId) { const q = DB.get('quotes', p.quoteId); q.entregada = true; q.historial.push({ fecha: today(), texto: 'Entregada (ruta)' }); DB.put('quotes', q); } });
  S.view.rRoute = null; S.view.rSel = {}; invalidate(); toast('Entregas marcadas', 'ok'); render();
};

/* =========================================================
   CALCULADORA DE MATERIALES
   ========================================================= */
VIEWS.calculadora = () => {
  const v = S.view, rules = DB.all('rules');
  const rule = DB.get('rules', v.kRule) || rules[0];
  if (!rule) return '<div class="card">No hay reglas. Créalas en Administración.</div>';
  v.kRule = rule.id;
  const modo = v.kModo || 'm2';
  const panelItem = (rule.items || []).find(i => i.tipo === 'panel');
  const panelBase = panelItem ? bySku(panelItem.sku) : null;
  const panelSku = v.kPanel && bySku(v.kPanel) ? v.kPanel : panelItem ? panelItem.sku : null;
  const panel = panelSku ? bySku(panelSku) : null;
  const panelOpts = panelBase ? DB.all('products').filter(p => p.activo !== false && p.cat === panelBase.cat && p.m2) : [];
  return {
    html: `<h1><i class="ico i-calc"></i> ¿Cuánto material necesito?</h1>
    <div class="grid g4" style="margin-bottom:14px">${rules.map(r => `<button class="btn ${r.id === rule.id ? '' : 'sec'} xl wrap" data-a="kRule" data-id="${r.id}">${ruleIcon(r.icono)} ${esc(r.nombre)}</button>`).join('')}</div>
    <div class="grid g2">
      <div class="card">
        <p class="muted">${esc(rule.desc)}</p>
        <div class="tabs"><button class="${modo === 'm2' ? 'on' : ''}" data-a="kModo" data-m="m2">Metros cuadrados</button><button class="${modo === 'hojas' ? 'on' : ''}" data-a="kModo" data-m="hojas">Número de ${panel && panel.unidad === 'pza' ? 'piezas' : 'hojas'}</button><button class="${modo === 'medidas' ? 'on' : ''}" data-a="kModo" data-m="medidas">Medidas</button></div>
        ${modo === 'm2' ? `<label class="f">¿Cuántos m²?<input id="k-m2" type="number" inputmode="decimal" min="0" step="any" value="${v.kM2 || ''}" data-i="kVal" data-k="kM2" placeholder="Ej.: 50" autofocus style="font-size:1.4em"></label>` : ''}
        ${modo === 'hojas' ? `<label class="f">¿Cuántas ${panel && panel.unidad === 'pza' ? 'piezas' : 'hojas'}?<input type="number" inputmode="decimal" min="0" step="1" value="${v.kHojas || ''}" data-i="kVal" data-k="kHojas" placeholder="Ej.: 100" style="font-size:1.4em"></label>` : ''}
        ${modo === 'medidas' ? `<div class="row"><label class="f grow">${rule.id === 'r3' || rule.id === 'r4' ? 'Largo (m)' : 'Largo del muro (m)'}<input type="number" inputmode="decimal" step="any" value="${v.kL || ''}" data-i="kVal" data-k="kL" style="font-size:1.3em"></label>
          <label class="f grow">${rule.id === 'r3' || rule.id === 'r4' ? 'Ancho (m)' : 'Alto (m)'}<input type="number" inputmode="decimal" step="any" value="${v.kH || ''}" data-i="kVal" data-k="kH" style="font-size:1.3em"></label></div>` : ''}
        ${panelOpts.length ? `<label class="f">Tipo de ${panelBase.cat === 'Paneles de yeso' ? 'panel' : 'plafón'}<select data-i="kPanel">${panelOpts.map(p => `<option value="${p.sku}" ${p.sku === panelSku ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>` : ''}
        <p class="small muted">Incluye ${rule.merma}% de desperdicio. ${rule.caras === 2 ? 'Muro con panel en las dos caras.' : ''}</p>
      </div>
      <div class="card" id="k-res"></div>
    </div>`, after: drawCalc
  };
};
function calcM2() {
  const v = S.view, rule = DB.get('rules', v.kRule), modo = v.kModo || 'm2';
  if (modo === 'm2') return Number(v.kM2) || 0;
  if (modo === 'medidas') return (Number(v.kL) || 0) * (Number(v.kH) || 0);
  const pi = (rule.items || []).find(i => i.tipo === 'panel');
  const p = bySku(v.kPanel && bySku(v.kPanel) ? v.kPanel : pi ? pi.sku : '');
  const cob = p ? Number(p.m2) || 2.973 : 2.973;
  return (Number(v.kHojas) || 0) * cob / (Number(rule.caras) || 1) / (1 + (Number(rule.merma) || 0) / 100);
}
function drawCalc() {
  const box = $('#k-res'); if (!box) return;
  const v = S.view, rule = DB.get('rules', v.kRule);
  const m2 = calcM2();
  if (!m2) { box.innerHTML = '<div class="empty">Escribe la medida y aquí aparece todo el material</div>'; return; }
  const pi = (rule.items || []).find(i => i.tipo === 'panel');
  const res = calcMaterials(rule, m2, v.kPanel && bySku(v.kPanel) ? v.kPanel : pi && pi.sku);
  S.view.kRes = res;
  const total = res.reduce((a, r) => a + r.importe, 0);
  box.innerHTML = `<h2>Para ${fmt(m2, 2)} m² necesitas:</h2>
    ${res.map(r => `<div class="list-item"><div style="font-size:1.6em;font-weight:800;min-width:70px;text-align:center;color:var(--azul)">${fmt(r.venta)}</div>
      <div class="grow"><b>${esc(plural(r.p.unidad, r.venta))} · ${esc(r.p.nombre)}</b>
      <div class="small muted">${r.p.contenido > 1 ? `${fmt(r.conMerma)} ${esc(r.p.unidadBase)} → ` : ''}${esc(r.expl)}${r.it.nota ? ' · ' + esc(r.it.nota) : ''}</div></div>
      <div class="right nowrap">${money0(r.importe)}</div></div>`).join('')}
    <div class="row between" style="font-size:1.25em;margin:10px 0"><b>Total aprox. (sin IVA)</b><b>${money0(total)}</b></div>
    <button class="btn verde xl block" data-a="kAgregar"><i class="ico i-plus"></i> Pasar todo a la cotización</button>
    <p class="small muted">Cálculo de referencia basado en la guía de instalación Panel Rey. Revisa con el plano de la obra.</p>`;
}
const RULE_ICONS = ['wall', 'panel', 'ceiling', 'grid', 'building', 'ruler', 'box'];
function ruleIcon(n) { return `<i class="ico i-${RULE_ICONS.includes(n) ? n : 'ruler'}"></i>`; }
function plural(u, n) { if (n === 1 || /^(kg|m|m²|l)$/i.test(u)) return u; return /[aeiou]$/i.test(u) ? u + 's' : u + 'es'; }
A.kRule = el => { S.view.kRule = el.dataset.id; S.view.kPanel = null; render(); };
A.kModo = el => { S.view.kModo = el.dataset.m; render(); };
I.kVal = (el, e) => { if (e.type !== 'input') return; S.view[el.dataset.k] = el.value; drawCalc(); };
I.kPanel = (el, e) => { if (e.type !== 'change') return; S.view.kPanel = el.value; drawCalc(); };
A.kAgregar = () => {
  const res = S.view.kRes || []; if (!res.length) return;
  if (!S.draft) S.draft = newDraft();
  res.forEach(r => { if (r.venta > 0) addToDraft(r.p, r.venta); });
  toast(`${res.length} productos agregados`, 'ok'); go('#/cotizar');
};

/* =========================================================
   CATÁLOGO
   ========================================================= */
VIEWS.catalogo = () => {
  const v = S.view;
  let ps = DB.all('products').filter(p => p.activo !== false || isAdmin());
  const cats = [...new Set(DB.all('products').map(p => p.cat))];
  if (v.pPR) ps = ps.filter(p => p.panelRey || /panel rey/i.test(p.marca));
  if (v.pCat) ps = ps.filter(p => p.cat === v.pCat);
  if (v.pTxt) { const r = searchProducts(v.pTxt, 500).map(p => p.id); ps = ps.filter(p => r.includes(p.id)); }
  const groups = {};
  ps.forEach(p => { (groups[p.cat] = groups[p.cat] || []).push(p); });
  return `<div class="row between"><h1><i class="ico i-box"></i> Catálogo</h1>${isAdmin() ? '<button class="btn sec" data-a="go" data-h="#/admin">Editar precios y productos</button>' : ''}</div>
    <div class="row" style="margin-bottom:10px"><div class="grow"><input type="search" placeholder="Buscar producto…" value="${esc(v.pTxt || '')}" data-i="pTxt"></div>
      <button class="btn ${v.pPR ? '' : 'sec'}" data-a="pPR"><img src="/dpp/assets/panel-rey.png" style="height:18px;border-radius:3px"> Solo Panel Rey</button></div>
    <div class="tabs"><button class="${!v.pCat ? 'on' : ''}" data-a="pCat" data-c="">Todo</button>${cats.map(c => `<button class="${v.pCat === c ? 'on' : ''}" data-a="pCat" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <p class="muted">${ps.length} productos ${v.pPR ? 'de Panel Rey' : ''}</p>
    ${Object.keys(groups).map(cat => `<div class="card tight"><h2>${esc(cat)}</h2><div class="tablewrap"><table class="t"><thead><tr><th>Clave</th><th>Producto</th><th>Marca</th><th>Unidad</th><th class="right">Precio</th>${isStaff() ? '<th class="right">Margen</th>' : ''}<th></th></tr></thead><tbody>
      ${groups[cat].map(p => `<tr><td class="small">${esc(p.sku)}</td><td><b>${esc(p.nombre)}</b>${p.desc ? `<div class="small muted">${esc(p.desc)}</div>` : ''}${p.activo === false ? ' <span class="badge rojo">inactivo</span>' : ''}</td>
        <td class="small">${esc(p.marca)}</td><td>${esc(p.unidad)}</td><td class="right nowrap"><b>${money(p.precio)}</b></td>
        ${isStaff() ? `<td class="right small">${p.precio ? fmt((p.precio - p.costo) / p.precio * 100, 1) + '%' : '—'}</td>` : ''}
        <td class="nowrap"><button class="btn sm" data-a="pAdd" data-id="${p.id}">+ Cotizar</button> <a class="btn sm sec" target="_blank" title="Buscar ficha técnica en internet" href="https://www.google.com/search?q=${encodeURIComponent(p.marca + ' ' + p.nombre.replace(/·.*/, '') + ' ficha técnica')}"><i class="ico i-search"></i></a></td></tr>`).join('')}
    </tbody></table></div></div>`).join('')}`;
};
A.pPR = () => { S.view.pPR = !S.view.pPR; render(); };
A.pCat = el => { S.view.pCat = el.dataset.c; render(); };
I.pTxt = (el, e) => { if (e.type !== 'input') return; S.view.pTxt = el.value; clearTimeout(I._p); I._p = setTimeout(() => { render(); const i = $('[data-i=pTxt]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); };
A.pAdd = el => { const p = DB.get('products', el.dataset.id); addToDraft(p, 1); toast(`+ ${p.nombre} (ve a ${isClient() ? 'Pedir cotización' : 'Cotizar'})`, 'ok'); };

/* =========================================================
   ADMINISTRACIÓN
   ========================================================= */
VIEWS.admin = () => {
  const tab = S.view.aTab || 'catalogo';
  const tabs = [['catalogo', '<i class="ico i-box"></i> Catálogo y precios'], ['reglas', '<i class="ico i-calc"></i> Reglas de cálculo'], ['fletes', '<i class="ico i-truck"></i> Fletes y zonas'], ['usuarios', '<i class="ico i-briefcase"></i> Ejecutivos'], ['score', '<i class="ico i-star"></i> Score y crédito'], ['empresa', '<i class="ico i-building"></i> Empresa'], ['datos', '<i class="ico i-save"></i> Datos']];
  const body = { catalogo: adminCatalogo, reglas: adminReglas, fletes: adminFletes, usuarios: adminUsuarios, score: adminScore, empresa: adminEmpresa, datos: adminDatos }[tab]();
  return `<h1><i class="ico i-sliders"></i> Administración</h1><div class="tabs">${tabs.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-a="aTab" data-t="${k}">${t}</button>`).join('')}</div>${body}`;
};
A.aTab = el => { S.view.aTab = el.dataset.t; render(); };

/* --- Catálogo --- */
function adminCatalogo() {
  const v = S.view, cats = [...new Set(DB.all('products').map(p => p.cat))], marcas = [...new Set(DB.all('products').map(p => p.marca))];
  let ps = DB.all('products');
  if (v.acCat) ps = ps.filter(p => p.cat === v.acCat);
  if (v.acTxt) { const t = norm(v.acTxt); ps = ps.filter(p => norm(p.sku + ' ' + p.nombre + ' ' + p.marca).includes(t)); }
  return `<div class="card">
    <p class="small muted"><i class="ico i-alert"></i> Los precios y costos cargados son <b>de ejemplo</b>. Captura los reales aquí o importa tu lista en CSV. Los cambios se guardan al salir de cada casilla.</p>
    <div class="row">
      <input type="search" placeholder="Buscar" value="${esc(v.acTxt || '')}" data-i="acTxt" style="max-width:260px">
      <select data-i="acCat" style="max-width:260px"><option value="">Todas las categorías</option>${cats.map(c => `<option ${v.acCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <button class="btn" data-a="prodEdit">+ Producto</button>
      <button class="btn sec" data-a="prodBulk">% Ajuste masivo</button>
      <button class="btn sec" data-a="csvExport"><i class="ico i-download"></i> Exportar CSV</button>
      <label class="btn sec"><i class="ico i-upload"></i> Importar CSV<input type="file" accept=".csv,text/csv" hidden data-i="csvImport"></label>
    </div></div>
    <div class="card tight tablewrap"><table class="t"><thead><tr><th>Clave</th><th>Producto</th><th>Unidad</th><th class="right">Precio</th><th class="right">Costo</th><th class="right">Margen</th><th class="right">Peso kg</th><th class="right">Contenido</th><th>Activo</th><th></th></tr></thead><tbody>
    ${ps.map(p => `<tr><td class="small">${esc(p.sku)}</td><td><b>${esc(p.nombre)}</b><div class="small muted">${esc(p.cat)} · ${esc(p.marca)}</div></td><td>${esc(p.unidad)}</td>
      <td class="right"><input class="mini" type="number" step="any" value="${p.precio}" data-i="prodF" data-id="${p.id}" data-f="precio"></td>
      <td class="right"><input class="mini" type="number" step="any" value="${p.costo}" data-i="prodF" data-id="${p.id}" data-f="costo"></td>
      <td class="right small" id="mg-${p.id}">${p.precio ? fmt((p.precio - p.costo) / p.precio * 100, 1) + '%' : '—'}</td>
      <td class="right"><input class="mini" type="number" step="any" value="${p.peso}" data-i="prodF" data-id="${p.id}" data-f="peso" style="width:70px"></td>
      <td class="right small">${p.contenido > 1 ? fmt(p.contenido, 2) + ' ' + esc(p.unidadBase) : '—'}</td>
      <td><input type="checkbox" ${p.activo !== false ? 'checked' : ''} data-i="prodAct" data-id="${p.id}" style="width:22px;height:22px"></td>
      <td><button class="iconbtn" data-a="prodEdit" data-id="${p.id}"><i class="ico i-edit"></i></button></td></tr>`).join('')}
    </tbody></table></div><datalist id="dl-marcas">${marcas.map(m => `<option value="${esc(m)}">`).join('')}</datalist><datalist id="dl-cats">${cats.map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;
}
I.acTxt = (el, e) => { if (e.type !== 'input') return; S.view.acTxt = el.value; clearTimeout(I._a); I._a = setTimeout(() => { render(); const i = $('[data-i=acTxt]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); };
I.acCat = (el, e) => { if (e.type !== 'change') return; S.view.acCat = el.value; render(); };
I.prodF = (el, e) => {
  if (e.type !== 'change') return;
  const p = DB.get('products', el.dataset.id); p[el.dataset.f] = Number(el.value) || 0; DB.put('products', p); resetIdx();
  const m = $('#mg-' + p.id); if (m) m.textContent = p.precio ? fmt((p.precio - p.costo) / p.precio * 100, 1) + '%' : '—';
  toast('Guardado', 'ok');
};
I.prodAct = (el, e) => { if (e.type !== 'change') return; const p = DB.get('products', el.dataset.id); p.activo = el.checked; DB.put('products', p); resetIdx(); };
A.prodEdit = el => {
  const p = el.dataset.id ? DB.get('products', el.dataset.id) : { id: uid('p'), sku: '', nombre: '', cat: S.view.acCat || '', marca: 'Panel Rey', unidad: 'pza', precio: 0, costo: 0, peso: 0, contenido: 1, unidadBase: 'pza', m2: 0, desc: '', activo: true };
  S.view.pEdit = p;
  const f = (k, l, t = 'text', extra = '') => `<label class="f">${l}<input id="pe-${k}" type="${t}" step="any" value="${esc(p[k])}" ${extra}></label>`;
  openModal(`<h2>${el.dataset.id ? 'Editar' : 'Nuevo'} producto</h2><div class="grid g2" style="gap:0 14px">
    ${f('sku', 'Clave / SKU')}${f('nombre', 'Nombre')}${f('cat', 'Categoría', 'text', 'list="dl-cats"')}${f('marca', 'Marca', 'text', 'list="dl-marcas"')}
    ${f('unidad', 'Unidad de venta (hoja, pza, caja…)')}${f('precio', 'Precio de venta sin IVA', 'number')}${f('costo', 'Costo', 'number')}${f('peso', 'Peso por unidad (kg)', 'number')}
    ${f('contenido', 'Contenido por unidad (ej. 1000 tornillos por caja)', 'number')}${f('unidadBase', 'Unidad del contenido (pza, m, kg)')}
    ${f('m2', 'm² que cubre (solo paneles/plafones)', 'number')}
    <label class="f" style="grid-column:1/-1">Descripción<textarea id="pe-desc">${esc(p.desc)}</textarea></label></div>
    <label class="row"><input type="checkbox" id="pe-pr" ${p.panelRey ? 'checked' : ''}> Es producto Panel Rey</label>
    <div class="row" style="margin-top:12px"><button class="btn verde" data-a="prodSave">Guardar</button><button class="btn sec" data-a="closeModal">Cancelar</button>
    ${el.dataset.id ? '<button class="btn rojo sm" style="margin-left:auto" data-a="prodDel">Eliminar</button>' : ''}</div>`, true);
};
A.prodSave = () => {
  const p = S.view.pEdit;
  ['sku', 'nombre', 'cat', 'marca', 'unidad', 'unidadBase', 'desc'].forEach(k => { p[k] = $('#pe-' + k).value.trim(); });
  ['precio', 'costo', 'peso', 'contenido', 'm2'].forEach(k => { p[k] = Number($('#pe-' + k).value) || 0; });
  if (!p.contenido) p.contenido = 1;
  p.panelRey = $('#pe-pr').checked;
  if (!p.sku || !p.nombre) return toast('Clave y nombre son obligatorios', 'err');
  if (DB.all('products').some(x => x.sku === p.sku && x.id !== p.id)) return toast('Esa clave ya existe', 'err');
  DB.put('products', p); resetIdx(); closeModal(); toast('Producto guardado', 'ok'); render();
};
A.prodDel = () => { if (!confirm('¿Eliminar producto? Mejor desactívalo si ya se usó en cotizaciones.')) return; DB.del('products', S.view.pEdit.id); resetIdx(); closeModal(); render(); };
A.prodBulk = () => {
  const cats = [...new Set(DB.all('products').map(p => p.cat))], marcas = [...new Set(DB.all('products').map(p => p.marca))];
  openModal(`<h2>Ajuste masivo de precios</h2>
    <label class="f">Aplicar a<select id="bk-filtro"><option value="">Todos los productos</option><optgroup label="Categoría">${cats.map(c => `<option value="c:${esc(c)}">${esc(c)}</option>`).join('')}</optgroup><optgroup label="Marca">${marcas.map(c => `<option value="m:${esc(c)}">${esc(c)}</option>`).join('')}</optgroup></select></label>
    <label class="f">Campo<select id="bk-campo"><option value="precio">Precio de venta</option><option value="costo">Costo</option><option value="ambos">Precio y costo</option></select></label>
    <label class="f">Porcentaje (usa negativo para bajar)<input id="bk-pct" type="number" step="any" value="5"></label>
    <div class="row"><button class="btn" data-a="prodBulkGo">Aplicar</button><button class="btn sec" data-a="closeModal">Cancelar</button></div>`);
};
A.prodBulkGo = () => {
  const f = $('#bk-filtro').value, campo = $('#bk-campo').value, pct = Number($('#bk-pct').value) || 0;
  let n = 0;
  DB.all('products').forEach(p => {
    if (f.startsWith('c:') && p.cat !== f.slice(2)) return;
    if (f.startsWith('m:') && p.marca !== f.slice(2)) return;
    if (campo !== 'costo') p.precio = r2(p.precio * (1 + pct / 100));
    if (campo !== 'precio') p.costo = r2(p.costo * (1 + pct / 100));
    p.updatedAt = Date.now(); DB.remotePut('products', p); n++;
  });
  DB.save(); resetIdx(); closeModal(); toast(`${n} productos actualizados`, 'ok'); render();
};
const CSV_COLS = ['sku', 'nombre', 'cat', 'marca', 'unidad', 'precio', 'costo', 'peso', 'contenido', 'unidadBase', 'm2', 'activo', 'desc'];
A.csvExport = () => {
  const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + CSV_COLS.join(',') + '\n' + DB.all('products').map(p => CSV_COLS.map(k => q(k === 'activo' ? (p.activo !== false ? 'si' : 'no') : p[k])).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `catalogo-dpp-${today()}.csv`; a.click();
};
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
I.csvImport = (el, e) => {
  if (e.type !== 'change' || !el.files[0]) return;
  const fr = new FileReader();
  fr.onload = () => {
    const rows = parseCSV(String(fr.result).replace(/^﻿/, ''));
    const head = rows.shift().map(h => h.trim());
    if (!head.includes('sku')) return toast('El CSV debe tener una columna "sku"', 'err');
    let nuevos = 0, act = 0;
    rows.filter(r => r.length > 1).forEach(r => {
      const o = {}; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); });
      if (!o.sku) return;
      let p = bySku(o.sku);
      if (!p) { p = { id: uid('p'), sku: o.sku, nombre: o.sku, cat: 'Sin categoría', marca: '', unidad: 'pza', precio: 0, costo: 0, peso: 0, contenido: 1, unidadBase: 'pza', m2: 0, desc: '', activo: true }; nuevos++; } else act++;
      CSV_COLS.forEach(k => {
        if (o[k] === undefined || o[k] === '') return;
        if (['precio', 'costo', 'peso', 'contenido', 'm2'].includes(k)) p[k] = Number(o[k].replace(/[$,\s]/g, '')) || 0;
        else if (k === 'activo') p.activo = !/^(no|0|false)$/i.test(o[k]);
        else p[k] = o[k];
      });
      p.updatedAt = Date.now(); DB.remotePut('products', p);
      if (!DB.get('products', p.id)) DB.data.products.push(p);
      resetIdx();
    });
    DB.save(); resetIdx(); toast(`CSV: ${act} actualizados, ${nuevos} nuevos`, 'ok'); render();
  };
  fr.readAsText(el.files[0], 'utf-8');
};

/* --- Reglas --- */
function adminReglas() {
  const rules = DB.all('rules'), v = S.view;
  const r = DB.get('rules', v.arRule) || rules[0];
  const skus = DB.all('products').map(p => `<option value="${esc(p.sku)}">${esc(p.nombre)}</option>`).join('');
  return `<div class="card"><p class="small muted">Aquí se alimenta la lógica de la calculadora: cuánto de cada material lleva <b>un metro cuadrado</b> de cada sistema. El renglón marcado como <b>panel</b> se calcula solo con los m² que cubre la hoja (caras ÷ m² por hoja).</p>
    <div class="row">${rules.map(x => `<button class="btn ${r && x.id === r.id ? '' : 'sec'} sm" data-a="arSel" data-id="${x.id}">${ruleIcon(x.icono)} ${esc(x.nombre)}</button>`).join('')}<button class="btn sm verde" data-a="arNew">+ Nuevo sistema</button></div></div>
    ${r ? `<div class="card"><div class="grid g4">
      <label class="f">Nombre<input type="text" value="${esc(r.nombre)}" data-i="arF" data-f="nombre"></label>
      <label class="f">Ícono<select data-i="arF" data-f="icono">${RULE_ICONS.map(k => `<option value="${k}" ${r.icono === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="f">Desperdicio %<input type="number" value="${r.merma}" data-i="arF" data-f="merma"></label>
      <label class="f">Caras con panel<input type="number" value="${r.caras}" data-i="arF" data-f="caras"></label></div>
      <label class="f">Descripción<input type="text" value="${esc(r.desc)}" data-i="arF" data-f="desc"></label>
      <datalist id="dl-skus">${skus}</datalist>
      <div class="tablewrap"><table class="t"><thead><tr><th>Panel</th><th>Clave del producto</th><th>Producto</th><th class="right">Cantidad por m²</th><th>Unidad</th><th>Nota</th><th></th></tr></thead><tbody>
      ${r.items.map((it, i) => { const p = bySku(it.sku); return `<tr><td><input type="checkbox" ${it.tipo === 'panel' ? 'checked' : ''} data-i="arIt" data-idx="${i}" data-f="tipo" style="width:22px;height:22px"></td>
        <td><input type="text" list="dl-skus" value="${esc(it.sku)}" data-i="arIt" data-idx="${i}" data-f="sku" style="min-width:150px"></td>
        <td class="small">${p ? esc(p.nombre) : '<span style="color:var(--rojo)">No existe</span>'}</td>
        <td class="right">${it.tipo === 'panel' ? '<span class="small muted">automático</span>' : `<input class="mini" type="number" step="any" value="${it.factor}" data-i="arIt" data-idx="${i}" data-f="factor">`}</td>
        <td class="small">${p ? esc(it.tipo === 'panel' ? p.unidad : p.unidadBase || p.unidad) : ''}</td>
        <td><input type="text" value="${esc(it.nota || '')}" data-i="arIt" data-idx="${i}" data-f="nota"></td>
        <td><button class="iconbtn" data-a="arDelIt" data-idx="${i}"><i class="ico i-x"></i></button></td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-a="arAddIt">+ Material</button><button class="btn sm rojo" style="margin-left:auto" data-a="arDel">Eliminar sistema</button></div></div>` : ''}`;
}
A.arSel = el => { S.view.arRule = el.dataset.id; render(); };
A.arNew = () => { const r = { id: uid('r'), nombre: 'Nuevo sistema', icono: 'ruler', desc: '', merma: 5, caras: 1, items: [{ tipo: 'panel', sku: 'PR-REG12-48', nota: '' }] }; DB.put('rules', r); S.view.arRule = r.id; render(); };
I.arF = (el, e) => { if (e.type !== 'change') return; const r = DB.get('rules', S.view.arRule) || DB.all('rules')[0]; r[el.dataset.f] = el.type === 'number' ? Number(el.value) || 0 : el.value; DB.put('rules', r); toast('Guardado', 'ok'); };
I.arIt = (el, e) => {
  if (e.type !== 'change') return;
  const r = DB.get('rules', S.view.arRule) || DB.all('rules')[0], it = r.items[+el.dataset.idx], f = el.dataset.f;
  if (f === 'tipo') { if (el.checked) { r.items.forEach(x => { if (x.tipo === 'panel') delete x.tipo; }); it.tipo = 'panel'; } else delete it.tipo; }
  else if (f === 'factor') it.factor = Number(el.value) || 0;
  else it[f] = el.value.trim();
  DB.put('rules', r); render();
};
A.arAddIt = () => { const r = DB.get('rules', S.view.arRule) || DB.all('rules')[0]; r.items.push({ sku: '', factor: 1, nota: '' }); DB.put('rules', r); render(); };
A.arDelIt = el => { const r = DB.get('rules', S.view.arRule) || DB.all('rules')[0]; r.items.splice(+el.dataset.idx, 1); DB.put('rules', r); render(); };
A.arDel = () => { const r = DB.get('rules', S.view.arRule) || DB.all('rules')[0]; if (confirm('¿Eliminar el sistema ' + r.nombre + '?')) { DB.del('rules', r.id); S.view.arRule = null; render(); } };

/* --- Fletes y zonas --- */
function adminFletes() {
  const s = DB.S, f = (k, l) => `<label class="f">${l}<input type="number" step="any" value="${esc(s[k])}" data-i="setF" data-f="${k}"></label>`;
  const sim = S.view.fSim || { kg: 2000, zona: 'z6' };
  const z = DB.get('zones', sim.zona) || DB.all('zones')[0];
  const km = z ? roadKm(s.bodegaLat, s.bodegaLng, z.lat, z.lng) : 0;
  const fl = calcFlete(Number(sim.kg) || 0, km);
  return `<div class="card"><h2>Costo de flete</h2>
    <p class="small muted">Flete = viajes × (salida + km ida y vuelta × costo por km) + maniobra por tonelada. Se elige el vehículo más barato que cumpla. El costo real del flete siempre se descuenta de la utilidad.</p>
    <div class="grid g4">${f('bodegaLat', 'Bodega: latitud')}${f('bodegaLng', 'Bodega: longitud')}${f('factorCarretera', 'Factor calle vs línea recta')}${f('maniobraTon', 'Maniobra $/tonelada')}
      ${f('fleteGratisDesde', 'Flete sin costo desde $ (sin IVA)')}${f('margenFlete', 'Margen sobre flete cobrado %')}${f('velocidad', 'Velocidad promedio km/h (rutas)')}${f('minParada', 'Minutos por parada')}</div></div>
  <div class="card"><h2>Vehículos</h2><div class="tablewrap"><table class="t"><thead><tr><th>Nombre</th><th class="right">Capacidad kg</th><th class="right">$ por km</th><th class="right">$ salida</th><th>Activo</th><th></th></tr></thead><tbody>
    ${DB.all('vehicles').map(v => `<tr><td><input type="text" value="${esc(v.nombre)}" data-i="vehF" data-id="${v.id}" data-f="nombre"></td>
      <td class="right"><input class="mini" type="number" value="${v.capacidad}" data-i="vehF" data-id="${v.id}" data-f="capacidad"></td>
      <td class="right"><input class="mini" type="number" step="any" value="${v.costoKm}" data-i="vehF" data-id="${v.id}" data-f="costoKm"></td>
      <td class="right"><input class="mini" type="number" step="any" value="${v.salida}" data-i="vehF" data-id="${v.id}" data-f="salida"></td>
      <td><input type="checkbox" ${v.activo !== false ? 'checked' : ''} data-i="vehF" data-id="${v.id}" data-f="activo" style="width:22px;height:22px"></td>
      <td><button class="iconbtn" data-a="vehDel" data-id="${v.id}"><i class="ico i-x"></i></button></td></tr>`).join('')}
    </tbody></table></div><button class="btn sm" data-a="vehAdd" style="margin-top:8px">+ Vehículo</button></div>
  <div class="card"><h2><i class="ico i-beaker"></i> Simulador de flete</h2><div class="row">
    <label class="f grow">Peso kg<input type="number" value="${sim.kg}" data-i="fSim" data-f="kg"></label>
    <label class="f grow">Zona<select data-i="fSim" data-f="zona">${DB.all('zones').map(x => `<option value="${x.id}" ${x.id === sim.zona ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label></div>
    <p style="font-size:1.15em">${fmt(km, 1)} km → <b>${esc(fl.vehiculo)}</b>${fl.viajes > 1 ? ' × ' + fl.viajes + ' viajes' : ''} · Costo <b>${money(fl.costo)}</b> · Se cobra <b>${money(fl.costo * (1 + (Number(s.margenFlete) || 0) / 100))}</b></p></div>
  <div class="card"><h2>Zonas de la ciudad</h2><p class="small muted">Cada cliente se asigna a la zona cuyo centro le queda más cerca. Los ejecutivos se asignan por zona.</p>
    <div class="tablewrap"><table class="t"><thead><tr><th>Color</th><th>Zona</th><th>Latitud</th><th>Longitud</th><th class="right">Clientes</th><th></th></tr></thead><tbody>
    ${DB.all('zones').map(z => `<tr><td><input type="color" value="${z.color}" data-i="zonF" data-id="${z.id}" data-f="color" style="width:50px;height:40px;border:none"></td>
      <td><input type="text" value="${esc(z.nombre)}" data-i="zonF" data-id="${z.id}" data-f="nombre"></td>
      <td><input class="mini" type="number" step="any" value="${z.lat}" data-i="zonF" data-id="${z.id}" data-f="lat" style="width:110px"></td>
      <td><input class="mini" type="number" step="any" value="${z.lng}" data-i="zonF" data-id="${z.id}" data-f="lng" style="width:110px"></td>
      <td class="right">${DB.all('clients').filter(c => c.zonaId === z.id).length}</td>
      <td><button class="iconbtn" data-a="zonDel" data-id="${z.id}"><i class="ico i-x"></i></button></td></tr>`).join('')}</tbody></table></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="zonAdd">+ Zona</button><button class="btn sm sec" data-a="zonReasign">Recalcular zona de todos los clientes</button></div></div>`;
}
I.setF = (el, e) => { if (e.type !== 'change') return; DB.S[el.dataset.f] = el.type === 'number' ? Number(el.value) : el.value; DB.saveSettings(); invalidate(); toast('Guardado', 'ok'); };
I.vehF = (el, e) => { if (e.type !== 'change') return; const v = DB.get('vehicles', el.dataset.id), f = el.dataset.f; v[f] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) || 0 : el.value; DB.put('vehicles', v); render(); };
A.vehAdd = () => { DB.put('vehicles', { id: uid('v'), nombre: 'Nuevo vehículo', capacidad: 1000, costoKm: 10, salida: 400, activo: true }); render(); };
A.vehDel = el => { if (confirm('¿Eliminar vehículo?')) { DB.del('vehicles', el.dataset.id); render(); } };
I.fSim = (el, e) => { if (e.type !== 'change') return; S.view.fSim = Object.assign(S.view.fSim || { kg: 2000, zona: 'z6' }, { [el.dataset.f]: el.value }); render(); };
I.zonF = (el, e) => { if (e.type !== 'change') return; const z = DB.get('zones', el.dataset.id), f = el.dataset.f; z[f] = el.type === 'number' ? Number(el.value) : el.value; DB.put('zones', z); };
A.zonAdd = () => { DB.put('zones', { id: uid('z'), nombre: 'Nueva zona', lat: 19.43, lng: -99.13, color: '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0') }); render(); };
A.zonDel = el => { if (DB.all('clients').some(c => c.zonaId === el.dataset.id)) return toast('Hay clientes en esa zona. Reasígnalos primero.', 'err'); if (confirm('¿Eliminar zona?')) { DB.del('zones', el.dataset.id); render(); } };
A.zonReasign = () => {
  if (!confirm('Cada cliente quedará en la zona más cercana a su ubicación. ¿Continuar?')) return;
  let n = 0; DB.all('clients').forEach(c => { if (c.lat == null) return; const z = zoneFor(c.lat, c.lng); if (z && z.id !== c.zonaId) { c.zonaId = z.id; DB.put('clients', c); n++; } });
  toast(`${n} clientes cambiaron de zona`, 'ok'); render();
};

/* --- Usuarios --- */
function adminUsuarios() {
  const us = DB.all('users');
  return `<div class="card"><div class="row between"><h2>Equipo</h2><button class="btn" data-a="usrEdit">+ Ejecutivo</button></div>
    <p class="small muted">Los clientes que se registran solos se asignan al ejecutivo de su zona con menos clientes.</p>
    <div class="tablewrap"><table class="t"><thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Zonas</th><th class="right">Meta mensual</th><th class="right">Clientes</th><th>Activo</th><th></th></tr></thead><tbody>
    ${us.map(u => `<tr><td><b>${esc(u.nombre)}</b><div class="small muted">${esc(u.tel || '')}</div></td><td>${esc(u.usuario)}</td><td>${u.rol}</td>
      <td class="small">${(u.zonas || []).map(z => `<span class="dot" style="background:${zoneColor(z)}"></span> ${esc(zoneName(z).split('(')[0])}`).join('<br>')}</td>
      <td class="right">${money0(u.meta)}</td><td class="right">${DB.all('clients').filter(c => c.ejecutivoId === u.id).length}</td>
      <td>${u.activo !== false ? '<i class="ico i-check"></i>' : '—'}</td><td><button class="iconbtn" data-a="usrEdit" data-id="${u.id}"><i class="ico i-edit"></i></button></td></tr>`).join('')}
    </tbody></table></div></div>
    <div class="card"><h2>Reasignar cartera</h2><div class="row">
      <select id="ra-de" style="flex:1">${us.filter(u => u.rol === 'ejecutivo').map(u => `<option value="${u.id}">${esc(u.nombre)}</option>`).join('')}</select><span>→</span>
      <select id="ra-a" style="flex:1">${us.filter(u => u.rol === 'ejecutivo').map(u => `<option value="${u.id}">${esc(u.nombre)}</option>`).join('')}</select>
      <button class="btn sec" data-a="usrReasign">Pasar clientes y cotizaciones abiertas</button></div></div>`;
}
A.usrEdit = el => {
  const u = el.dataset.id ? DB.get('users', el.dataset.id) : { id: uid('u'), rol: 'ejecutivo', nombre: '', usuario: '', pin: '', tel: '', email: '', zonas: [], meta: 500000, activo: true };
  S.view.uEdit = u;
  openModal(`<h2>${el.dataset.id ? 'Editar' : 'Nuevo'} usuario</h2><div class="grid g2" style="gap:0 14px">
    <label class="f">Nombre<input id="ue-nombre" type="text" value="${esc(u.nombre)}" autofocus></label>
    <label class="f">Usuario para entrar<input id="ue-usuario" type="text" value="${esc(u.usuario)}" autocapitalize="none"></label>
    <label class="f">NIP<input id="ue-pin" type="text" inputmode="numeric" value="${esc(u.pin)}"></label>
    <label class="f">Rol<select id="ue-rol"><option value="ejecutivo" ${u.rol === 'ejecutivo' ? 'selected' : ''}>Ejecutivo</option><option value="admin" ${u.rol === 'admin' ? 'selected' : ''}>Administrador</option></select></label>
    <label class="f">Teléfono / WhatsApp<input id="ue-tel" type="tel" value="${esc(u.tel)}"></label>
    <label class="f">Correo<input id="ue-email" type="email" value="${esc(u.email)}"></label>
    <label class="f">Meta de venta mensual (sin IVA)<input id="ue-meta" type="number" value="${u.meta || 0}"></label>
    <label class="f row" style="margin-top:28px"><input id="ue-act" type="checkbox" ${u.activo !== false ? 'checked' : ''} style="width:22px;height:22px"> Activo</label></div>
    <h3>Zonas que atiende</h3><div class="grid g3" style="gap:6px">${DB.all('zones').map(z => `<label class="row small"><input type="checkbox" class="ue-z" value="${z.id}" ${(u.zonas || []).includes(z.id) ? 'checked' : ''} style="width:22px;height:22px"><span class="dot" style="background:${z.color}"></span>${esc(z.nombre)}</label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="btn verde" data-a="usrSave">Guardar</button><button class="btn sec" data-a="closeModal">Cancelar</button></div>`, true);
};
A.usrSave = () => {
  const u = S.view.uEdit;
  ['nombre', 'usuario', 'pin', 'rol', 'tel', 'email'].forEach(k => { u[k] = $('#ue-' + k).value.trim(); });
  u.tel = digits(u.tel); u.meta = Number($('#ue-meta').value) || 0; u.activo = $('#ue-act').checked;
  u.zonas = $$('.ue-z').filter(x => x.checked).map(x => x.value);
  if (!u.nombre || !u.usuario || !u.pin) return toast('Nombre, usuario y NIP son obligatorios', 'err');
  if (DB.all('users').some(x => x.usuario.toLowerCase() === u.usuario.toLowerCase() && x.id !== u.id)) return toast('Ese usuario ya existe', 'err');
  if (u.id === S.user.id && u.rol !== 'admin') return toast('No puedes quitarte el rol de administrador', 'err');
  DB.put('users', u); if (u.id === S.user.id) S.user = u;
  closeModal(); toast('Guardado', 'ok'); render();
};
A.usrReasign = () => {
  const de = $('#ra-de').value, a = $('#ra-a').value;
  if (de === a) return toast('Elige dos ejecutivos distintos', 'err');
  if (!confirm(`¿Pasar toda la cartera de ${userName(de)} a ${userName(a)}?`)) return;
  let n = 0;
  DB.all('clients').forEach(c => { if (c.ejecutivoId === de) { c.ejecutivoId = a; DB.put('clients', c); n++; } });
  DB.all('quotes').forEach(q => { if (q.ejecutivoId === de && isOpen(q)) { q.ejecutivoId = a; DB.put('quotes', q); } });
  toast(`${n} clientes reasignados`, 'ok'); render();
};

/* --- Score --- */
function adminScore() {
  const s = DB.S;
  return `<div class="card"><h2>Cómo se calcula el score (0–100)</h2>
    <table class="t"><tbody>
      <tr><td>Compras de los últimos 12 meses</td><td>hasta 30 pts (tope ${money0(s.scoreVentaTope || 500000)})</td></tr>
      <tr><td>Frecuencia (pedidos al año)</td><td>hasta 15 pts (12 pedidos o más)</td></tr>
      <tr><td>Compra reciente</td><td>10 pts ≤30 días · 6 ≤90 · 3 ≤180</td></tr>
      <tr><td>Potencial de compra mensual</td><td>hasta 15 pts (tope ${money0(s.scorePotTope || 200000)})</td></tr>
      <tr><td>Industria</td><td>peso de la industria × 15</td></tr>
      <tr><td>Pago puntual</td><td>15 a tiempo · 9 hasta 10 días tarde · 4 hasta 30 · 0 más</td></tr></tbody></table>
    <p><b>A · Cliente clave</b> 70+ &nbsp; <b>B · En crecimiento</b> 45–69 &nbsp; <b>C · Ocasional</b> menos de 45</p>
    <div class="grid g4">
      <label class="f">Tope de compras 12m ($)<input type="number" value="${s.scoreVentaTope || 500000}" data-i="setF" data-f="scoreVentaTope"></label>
      <label class="f">Tope potencial mensual ($)<input type="number" value="${s.scorePotTope || 200000}" data-i="setF" data-f="scorePotTope"></label>
      <label class="f">Margen mínimo permitido %<input type="number" value="${s.margenMinimo}" data-i="setF" data-f="margenMinimo"></label></div></div>
  <div class="card"><h2>Peso por industria</h2><p class="small muted">1.0 = la industria más valiosa para DPP. Ajusta según tu experiencia.</p>
    ${DB.all('industries').map(i => `<div class="row" style="margin-bottom:6px"><input type="text" value="${esc(i.nombre)}" data-i="indF" data-id="${i.id}" data-f="nombre" style="flex:1"><input class="mini" type="number" step="0.05" min="0" max="1" value="${i.peso}" data-i="indF" data-id="${i.id}" data-f="peso"></div>`).join('')}
    <button class="btn sm" data-a="indAdd">+ Industria</button></div>
  <div class="card"><h2>Crédito sugerido</h2>
    <p class="small muted">Base = mayor entre la compra promedio mensual (6 meses) y el 40% del potencial · × (días de crédito ÷ 30) · × multiplicador del nivel · × factor de pago puntual. Clientes con menos de 6 meses: tope $50,000. Se redondea a múltiplos de $5,000.</p>
    <div class="grid g3">${['A', 'B', 'C'].map(t => `<label class="f">Multiplicador nivel ${t}<input type="number" step="0.1" value="${(s.tier || {})[t]}" data-i="tierF" data-t="${t}"></label>`).join('')}</div></div>`;
}
I.indF = (el, e) => { if (e.type !== 'change') return; const i = DB.get('industries', el.dataset.id); i[el.dataset.f] = el.type === 'number' ? Number(el.value) : el.value; DB.put('industries', i); invalidate(); toast('Guardado', 'ok'); };
A.indAdd = () => { DB.put('industries', { id: uid('i'), nombre: 'Nueva industria', peso: 0.5 }); render(); };
I.tierF = (el, e) => { if (e.type !== 'change') return; DB.S.tier = Object.assign({}, DB.S.tier, { [el.dataset.t]: Number(el.value) || 0 }); DB.saveSettings(); toast('Guardado', 'ok'); };

/* --- Empresa --- */
function adminEmpresa() {
  const s = DB.S, f = (k, l) => `<label class="f">${l}<input type="text" value="${esc(s[k])}" data-i="setT" data-f="${k}"></label>`;
  return `<div class="card"><h2>Datos que salen en la cotización</h2><div class="grid g2" style="gap:0 14px">
    ${f('empresa', 'Razón social')}${f('corto', 'Nombre corto')}${f('rfc', 'RFC')}${f('direccion', 'Dirección')}${f('telefonos', 'Teléfonos')}${f('email', 'Correo')}${f('web', 'Página web')}${f('redes', 'Redes sociales')}
    <label class="f">IVA %<input type="number" value="${s.iva}" data-i="setF" data-f="iva"></label>
    <label class="f">Vigencia de cotización (días)<input type="number" value="${s.vigencia}" data-i="setF" data-f="vigencia"></label>
    <label class="f">Días para el primer seguimiento<input type="number" value="${s.diasSeguimiento}" data-i="setF" data-f="diasSeguimiento"></label></div>
    <label class="f">Condiciones comerciales<textarea data-i="setT" data-f="condiciones">${esc(s.condiciones)}</textarea></label></div>`;
}
I.setT = (el, e) => { if (e.type !== 'change') return; DB.S[el.dataset.f] = el.value; DB.saveSettings(); toast('Guardado', 'ok'); };

/* --- Datos --- */
function adminDatos() {
  const s = DB.S, hasDemo = DB.all('users').some(u => u.demo) || DB.all('clients').some(c => c.demo);
  return `<div class="card"><h2>Respaldo</h2><p class="small muted">Descarga todo (catálogo, clientes, cotizaciones, configuración) en un archivo. Guárdalo seguido.</p>
    <div class="row"><button class="btn" data-a="bkExport"><i class="ico i-download"></i> Descargar respaldo</button><label class="btn sec"><i class="ico i-upload"></i> Restaurar respaldo<input type="file" accept=".json" hidden data-i="bkImport"></label></div></div>
  <div class="card"><h2>Servidor compartido (Supabase)</h2>
    <p class="small muted">${DB.supa ? '<i class="ico i-check"></i> Conectado. Los cambios se comparten entre equipos.' : ' Sin servidor: los datos viven solo en este navegador.'} Para que todos (Mac, PC, Android, iPhone) vean lo mismo, crea un proyecto gratis en supabase.com, ejecuta este SQL y pega la URL y la llave pública.</p>
    <pre style="background:#0f1b2a;color:#cfe3ff;padding:12px;border-radius:10px;overflow:auto;font-size:12px">create table if not exists dpp_records (
  col text not null, id text not null, data jsonb not null default '{}',
  updated_at bigint not null default 0, deleted boolean not null default false,
  primary key (col, id));
alter table dpp_records enable row level security;
create policy "dpp acceso" on dpp_records for all using (true) with check (true);</pre>
    <div class="grid g2"><label class="f">URL<input id="sv-url" type="text" value="${esc(s.supaUrl)}"></label><label class="f">Llave pública (anon)<input id="sv-key" type="text" value="${esc(s.supaKey)}"></label></div>
    <div class="row"><button class="btn" data-a="srvSave">Guardar y sincronizar</button>${DB.supa ? '<button class="btn sec" data-a="syncNow"><i class="ico i-sync"></i> Sincronizar ahora</button>' : ''}</div></div>
  <div class="card"><h2>Datos de ejemplo</h2>
    ${hasDemo ? `<p class="small muted">La app trae ejecutivos, clientes y cotizaciones de prueba para que la conozcas. Bórralos cuando empieces a usarla de verdad (se conservan catálogo, reglas, zonas y configuración).</p><button class="btn rojo" data-a="demoClear"><i class="ico i-trash"></i> Borrar datos de ejemplo</button>` : '<p class="muted">No hay datos de ejemplo.</p>'}
    <button class="btn sec" data-a="demoReset" style="margin-left:8px">↺ Reiniciar todo de fábrica</button></div>`;
}
A.bkExport = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(DB.data)], { type: 'application/json' }));
  a.download = `respaldo-dpp-${today()}.json`; a.click();
};
I.bkImport = (el, e) => {
  if (e.type !== 'change' || !el.files[0]) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result);
      if (!d.products || !d.users) throw new Error('Archivo no válido');
      if (!confirm('Esto reemplaza todos los datos de este equipo. ¿Continuar?')) return;
      DB.data = d; DB.save(); DB.load(); resetIdx(); invalidate(); toast('Respaldo restaurado', 'ok'); render();
    } catch (err) { toast('No se pudo leer: ' + err.message, 'err'); }
  };
  fr.readAsText(el.files[0]);
};
A.demoClear = () => {
  if (!confirm('¿Borrar ejecutivos, clientes y cotizaciones de ejemplo?')) return;
  ['users', 'clients', 'quotes'].forEach(col => DB.all(col).filter(x => x.demo).forEach(x => DB.del(col, x.id)));
  DB.data.activity = DB.data.activity.filter(a => !String(a.ref || '').match(/^(c\d+|q\d+)$/));
  DB.save(); invalidate(); toast('Datos de ejemplo eliminados', 'ok'); render();
};
A.demoReset = () => {
  if (!confirm('Se borra TODO en este equipo y se cargan los datos de fábrica con ejemplos. ¿Seguro?')) return;
  const keep = { supaUrl: DB.S.supaUrl, supaKey: DB.S.supaKey };
  DB.data = buildSeed(true); Object.assign(DB.data.settings[0], keep); DB.save(); resetIdx(); invalidate();
  S.user = DB.get('users', 'u1'); localStorage.setItem('dpp_session', JSON.stringify({ tipo: 'staff', id: 'u1' }));
  toast('Reiniciado', 'ok'); render();
};

boot();
