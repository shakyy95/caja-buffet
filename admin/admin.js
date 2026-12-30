/* Administración del buffet. La clave vive sólo en esta pestaña; todo permiso se controla en el puente de la planilla. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), MIO = location.hostname === 'localhost', LL = 'buffet-admin-url', FIJA = 'https://script.google.com/macros/s/AKfycbxES_BUUisJtohqTUSs2rLSKjL2NBYuSkfOI56UQ9dMFR5YG880OHB3Ha6yLAaEKvOm/exec';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), pesos = n => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n || 0)).toLocaleString('es-AR');
  const hora = s => s ? new Date(s).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '') : '', dia = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
  const plural = (n, a, b) => (n || 0).toLocaleString('es-AR') + ' ' + (n === 1 ? a : b || a + 's');
  const COMS = ['Directiva', 'Fútbol Mayor', 'Fútbol Infantil', 'Patín'], num = n => (n || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 }), dec = s => Number(String(s).trim().replace(/\./g, '').replace(',', '.'));
  const pesosTxt = s => String(s ?? '').replace(/\$(\d{4,})/g, (m, n) => pesos(Number(n)));   // los detalles de Actividad vienen sin puntos
  /** Punto de miles mientras se escribe. Con decimales, el punto recién tecleado vale como coma. */
  function miles(t, e) {
    const con = t.name === 'cantidad' || t.name === 'minimo'; let v = t.value, c = t.selectionEnd;
    if (con && (e.data === '.' || (e.inputType === 'insertFromPaste' && /^\d+\.\d+$/.test(v) && !/^\d{1,3}\.\d{3}$/.test(v)))) { const i = e.data === '.' ? c - 1 : v.indexOf('.'); v = v.slice(0, i) + (v.includes(',') ? '' : ',') + v.slice(i + 1); }
    const der = v.slice(c).replace(/[^\d,]/g, '').length, [a, ...b] = v.replace(con ? /[^\d,]/g : /\D/g, '').split(','), n = a.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.') + (b.length ? ',' + b.join('') : '');
    if (n === t.value) return; t.value = n; let p = n.length, k = der; while (k > 0 && p > 0) { p--; if (n[p] !== '.') k--; } if (n[p - 1] === '.') p--; t.setSelectionRange(p, p);
  }
  let com = COMS[1];
  let clave = sessionStorage.getItem('clave') || '', yo = null, sec = 'eventos', D = {}, elegido = '', turno = 0;
  const lk = /^#p=([\w-]{20,200})$/.exec(location.hash); if (lk) history.replaceState(null, '', location.pathname);
  let url = localStorage.getItem(LL) || ''; try { url = url || (JSON.parse(localStorage.getItem('buffet-caja') || '{}').cfg || {}).url || ''; } catch (e) { }
  if (!url) url = FIJA;
  if (!url && lk) url = 'https://script.google.com/macros/s/' + lk[1] + '/exec';

  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('ver'), Math.max(2500, t.length * 60)); }
  async function pedir(op, d) {
    let u; try { u = new URL(url); } catch (e) { throw Error('La dirección de la planilla no es válida.'); }
    if (!(u.protocol === 'https:' && u.hostname === 'script.google.com') && !(MIO && u.hostname === 'localhost')) throw Error('La dirección tiene que empezar con https://script.google.com/');
    let t, j; try { t = await (await fetch(u, { method: 'POST', cache: 'no-store', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...d, op, clave, dispositivo: 'administración' }), signal: AbortSignal.timeout(45000) })).text(); } catch (e) { throw Error('No hay conexión con la planilla.'); }
    try { j = JSON.parse(t); } catch (e) { throw Error('La dirección no contestó como la planilla.'); }
    if (!j.ok) { if (yo && (j.codigo === 'clave' || /^Para esto hace falta la clave de un admin/.test(j.error))) salir(); throw Error(j.error); } yo = j.yo; return j;
  }

  // ---- entrar
  function entrada(mal) {
    document.body.classList.add('fuera'); $('#cab').hidden = $('#nav').hidden = true;
    $('#main').innerHTML = `<form class="entra" data-f="entrar"><div class="fila"><img src="../img/escudo.png" alt=""><div class="cre"><h1>Administración</h1><p class="k">Granaderos Atletic Club</p></div></div>
      ${url ? '' : '<label>Dirección del puente (termina en /exec)<input name="url" type="url" required placeholder="https://script.google.com/macros/s/…/exec"></label>'}
      <label>Clave de administrador<input name="clave" type="password" required autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="mal" role="alert">${esc(mal || '')}</p><button class="btn">Entrar</button>${url ? '<p class="k" style="margin-top:14px"><button type="button" class="sec" data-a="otraurl">Cambiar la dirección</button></p>' : ''}</form>`;
  }
  // Lo último leído vive en esta pestaña, igual que la clave: al recargar se ve enseguida y se actualiza por detrás.
  function recordar() { try { sessionStorage.setItem('datos', JSON.stringify({ yo, D })); } catch (e) { sessionStorage.removeItem('datos'); } }
  async function precargar() {   // de a una: el puente atiende por turno y las cajas van primero
    const de = clave; for (const s of Object.keys(SEC)) { if (D[s]) continue; try { const r = await OP[s](); if (clave !== de || !yo) return; if (!D[s]) { D[s] = r; recordar(); } } catch (e) { return; } }
  }
  function abrirPanel() { document.body.classList.remove('fuera'); $('#cab').hidden = $('#nav').hidden = false; $('#quien').textContent = yo.nombre + ' · administrador'; pintar(); }
  function retomar() {
    let g; try { g = JSON.parse(sessionStorage.getItem('datos')); } catch (e) { } if (!g || !g.yo || !g.D || !g.D.eventos) return false;
    yo = g.yo; D = g.D; elegido = D.eventos.detalle ? D.eventos.detalle.id : ''; abrirPanel(); cargar().then(() => { if (yo) precargar(); }); return true;
  }
  function salir() { clave = ''; yo = null; D = {}; sessionStorage.removeItem('clave'); sessionStorage.removeItem('datos'); if ($('#dlg').open) $('#dlg').close(); entrada(); }
  async function entrar() {
    try { const r = await pedir('admin.eventos'); D.eventos = r; elegido = r.detalle ? r.detalle.id : ''; } catch (e) { const m = /administrador\.$/.test(e.message) && !/Hablá/.test(e.message) ? 'Esa clave es de cajero. Acá hace falta una de administrador.' : e.message; clave = ''; yo = null; sessionStorage.removeItem('clave'); entrada(m); return; }
    sessionStorage.setItem('clave', clave); localStorage.setItem(LL, url); recordar(); abrirPanel(); precargar();
  }

  // ---- secciones
  const SEC = { eventos: 'Eventos', stock: 'Stock', productos: 'Productos', claves: 'Claves', registro: 'Actividad' };
  const OP = { eventos: () => pedir('admin.eventos', { evento: elegido }), stock: () => pedir('admin.stock'), productos: () => pedir('admin.productos'), claves: () => pedir('admin.claves'), registro: () => pedir('admin.registro') };
  async function cargar(callado) {
    const n = ++turno, s = sec; if (!callado && !D[s]) $('#main').innerHTML = '<p class="k">Leyendo la planilla…</p>';
    try { const r = await OP[s](); if (n !== turno || !yo) return; D[s] = r; recordar(); pintar(); } catch (e) { if (n === turno && yo && !callado) { if (!D[s]) $('#main').innerHTML = `<p class="mal">${esc(e.message)}</p><p style="margin-top:12px"><button class="sec" data-a="recargar">Probar de nuevo</button></p>`; else toast(e.message); } }
  }
  function pintar() { $('#nav').innerHTML = Object.keys(SEC).map(k => `<button data-a="ir" data-v="${k}"${k === sec ? ' aria-current="page"' : ''}>${SEC[k]}</button>`).join(''); if (D[sec]) $('#main').innerHTML = VISTA[sec](D[sec]); }
  const cabeza = (t, b) => `<div class="fila"><h1 class="cre">${t}</h1>${b || ''}</div>`, vacio = t => `<p class="k">${t}</p>`;
  const VISTA = {
    eventos(r) {
      if (!r.detalle) return cabeza('Eventos') + `<div class="panel">${vacio('Todavía no hay eventos. Se crean desde la caja.')}</div>`;
      const d = r.detalle, e = r.eventos.find(e => e.id === d.id), v = d.ventas.filter(v => !v.anulada), an = d.ventas.filter(v => v.anulada), sum = (l, k) => l.reduce((a, x) => a + x[k], 0), pr = {};
      v.forEach(x => x.items.forEach(i => { const p = pr[i.producto] = pr[i.producto] || { q: 0, t: 0 }; p.q += i.cantidad; p.t += i.cantidad * i.precio; })); const l = Object.entries(pr).sort((a, b) => b[1].t - a[1].t), mx = l.length ? l[0][1].t || 1 : 1;
      return `<div class="fila"><div class="cre"><h1>${esc(e.nombre)}</h1><p class="k"><span class="chip">${esc(e.comision)}</span> ${dia(e.fecha)} · ${esc(e.estado)}</p></div><button class="sec" data-a="recargar">Actualizar</button></div>
        <label>Evento<select id="ev">${r.eventos.map(x => `<option value="${esc(x.id)}"${x.id === d.id ? ' selected' : ''}>${esc(x.nombre)} · ${esc(x.comision)} · ${dia(x.fecha)} · ${pesos(x.total)}</option>`).join('')}</select></label>
        <div class="kpis"><div class="kpi"><span class="k">Total vendido</span><strong>${pesos(sum(v, 'total'))}</strong></div><div class="kpi"><span class="k">Efectivo</span><strong>${pesos(sum(v, 'efectivo'))}</strong></div><div class="kpi"><span class="k">Transferencias</span><strong>${pesos(sum(v, 'transferencia'))}</strong></div><div class="kpi"><span class="k">Ventas</span><strong>${v.length}</strong></div></div>
        <div class="cols"><div><section class="panel"><h2>Cajas</h2>${d.cajas.map(c => { const x = v.filter(v => v.caja === c.caja), dif = c.diferencia; return `<div class="it"><div class="cre"><b>Caja ${c.caja}</b> · ${esc(c.atiende)} <span class="chip ${c.estado === 'Cerrada' ? 'g' : 'v'}">${esc(c.estado)}</span><br><span class="k">${plural(x.length, 'venta')} · fondo ${pesos(c.fondo)}${c.estado === 'Cerrada' ? ` · contado ${pesos(c.contado)} · <span class="${dif ? 'mal' : 'bien'}">${dif ? (dif < 0 ? 'faltan ' : 'sobran ') + pesos(Math.abs(dif)) : 'cierra justo'}</span>` : ''}</span></div><b class="n">${pesos(sum(x, 'total'))}</b></div>`; }).join('') || vacio('Ninguna caja abierta.')}</section>
        <section class="panel"><h2>Por producto</h2>${l.map(([n, p]) => `<div class="it"><div class="cre"><b>${esc(n)}</b> <span class="k">× ${num(p.q)}</span><div class="bar" style="width:${p.t / mx * 100}%"></div></div><b class="n">${pesos(p.t)}</b></div>`).join('') || vacio('Sin ventas.')}</section></div>
        <section class="panel"><h2>Ventas${an.length ? ` <span class="k">· ${plural(an.length, 'anulada')}</span>` : ''}</h2>${d.ventas.map(x => `<div class="it${x.anulada ? ' apag' : ''}"><div class="cre"><b>${esc(x.ticket)}</b> <span class="k">${hora(x.fecha)} · ${esc(x.clave || x.atiende)}</span><br><span class="k">${esc(x.items.map(i => i.cantidad + ' ' + i.producto).join(', '))}${x.anulada ? ' · anuló ' + esc(x.anulo) : ''}</span></div><b class="n">${pesos(x.total)}</b></div>`).join('') || vacio('Sin ventas.')}</section></div>`;
    },
    stock(r) {
      const s = r.stock[com] || {}, x = r.resumen[com], g = x.total - x.costo, ps = r.productos.filter(p => !p.comisiones.length || p.comisiones.includes(com) || s[p.producto]), otro = Object.entries(r.stock[''] || {}).filter(e => e[1]), rep = ps.filter(p => p.minimo != null && p.producto in s && s[p.producto] <= p.minimo).length;
      return cabeza('Stock', '<button class="sec" data-a="recargar">Actualizar</button>') + `<label>Subcomisión<select id="com">${r.comisiones.map(c => `<option${c === com ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <div class="kpis"><div class="kpi"><span class="k">Vendido en total</span><strong>${pesos(x.total)}</strong></div><div class="kpi"><span class="k">Costo</span><strong>${x.sinCosto.length ? '—' : pesos(x.costo)}</strong></div><div class="kpi"><span class="k">Ganancia</span><strong>${x.sinCosto.length ? '—' : pesos(g)}</strong></div><div class="kpi"><span class="k">Para reponer</span><strong>${rep}</strong></div></div>
        ${x.sinCosto.length ? `<p class="k" style="margin-top:10px">Para ver la ganancia falta el costo de: ${esc(x.sinCosto.join(', '))}. Se carga en Productos.</p>` : ''}${otro.length ? `<p class="mal" style="margin-top:10px">Hay movimientos cargados a mano sin subcomisión: ${esc(otro.map(e => e[0] + ' (' + num(e[1]) + ')').join(', '))}. Completala en la columna J de Movimientos.</p>` : ''}
        <div class="cols"><section class="panel"><h2>${esc(com)}</h2>${ps.map(p => { const q = s[p.producto], hay = p.producto in s, bajo = hay && p.minimo != null && q <= p.minimo; return `<div class="it"><div class="cre"><b>${esc(p.producto)}</b>${bajo ? ' <span class="chip">Reponer</span>' : ''}<br><span class="k">${hay ? p.minimo == null ? 'sin mínimo' : 'mínimo ' + num(p.minimo) : 'sin cargar'}</span></div><b class="n${q < 0 ? ' mal' : ''}">${hay ? num(q) : '—'}</b><button class="sec" data-a="mover" data-v="${esc(p.producto)}">Cargar</button></div>`; }).join('') || vacio('Sin productos.')}</section>
        <section class="panel"><h2>Últimos movimientos</h2>${r.movimientos.filter(m => m.comision === com).map(m => `<div class="it"><div class="cre"><b>${esc(m.producto)}</b> <span class="k">${hora(m.fecha)} · ${esc(m.quien)}</span><br><span class="k">${esc(m.nota || m.tipo)}</span></div><b class="n${m.cantidad < 0 ? ' mal' : ''}">${m.cantidad > 0 ? '+' : ''}${num(m.cantidad)}</b></div>`).join('') || vacio('Todavía no hay compras, conteos ni pases.')}</section></div>`;
    },
    productos(r) {
      const g = {}; r.productos.forEach(p => (g[p.categoria || 'Otros'] = g[p.categoria || 'Otros'] || []).push(p));
      return cabeza('Productos', '<button class="btn" data-a="producto">Agregar</button>') + '<p class="k">Los cambios se guardan en la planilla. Cada caja los toma al tocar Actualizar o al abrir.</p>' + Object.keys(g).map(c => `<section class="panel"><h2>${esc(c)}</h2>${g[c].map(p => `<div class="it"><div class="cre"><b>${esc(p.producto)}</b>${p.enCaja ? '' : ' <span class="chip g">fuera de la caja</span>'}<br><span class="k">${[p.comisiones.length && p.comisiones.length < COMS.length ? 'sólo ' + p.comisiones.join(', ') : 'todas', p.unoPorUnidad ? 'un vale por unidad' : '', p.costo == null ? '' : 'costo ' + pesos(p.costo), p.base ? 'sale de ' + p.base : ''].filter(Boolean).map(esc).join(' · ')}</span></div><b class="n">${p.precio == null ? '' : pesos(p.precio)}</b><button class="sec" data-a="producto" data-v="${esc(p.producto)}">Editar</button></div>`).join('')}</section>`).join('');
    },
    claves(r) {
      return cabeza('Claves', '<button class="btn" data-a="nuevaclave">Nueva clave</button>') + `<section class="panel">${r.claves.map(k => `<div class="it anc"><div class="cre"><b>${esc(k.nombre)}</b> <span class="chip ${k.rol === 'admin' ? '' : 'g'}">${k.rol === 'admin' ? 'Administrador' : 'Cajero' + (k.comision ? ' · ' + esc(k.comision) : '')}</span> ${k.activa ? k.vigente ? '' : '<span class="chip g">Vencida</span>' : '<span class="chip g">Cortada</span>'}${k.propia ? ' <span class="chip v">Tu clave</span>' : ''}<br>
        <span class="k">Termina en ${esc(k.fin)} · ${k.uso ? 'último uso ' + hora(k.uso) + (k.dispositivo ? ' en ' + esc(k.dispositivo) : '') : 'sin usar'}${k.vence ? ' · vence ' + dia(k.vence) : ''}<br>${plural(k.ventas, 'venta')} · ${pesos(k.total)}${k.anuladas ? ' · ' + plural(k.anuladas, 'anulada') : ''}</span></div>${k.propia ? '' : `<button class="sec" data-a="cambiar" data-v="${esc(k.id)}">Cambiar</button><button class="sec${k.activa ? ' mal' : ''}" data-a="cortar" data-v="${esc(k.id)}">${k.activa ? 'Cortar' : 'Habilitar'}</button>`}</div>`).join('')}</section>`;
    },
    registro(r) { return cabeza('Actividad', '<button class="sec" data-a="recargar">Actualizar</button>') + `<section class="panel">${r.registro.map(x => `<div class="it"><div class="cre"><b>${esc(x.accion)}</b> <span class="k">${hora(x.fecha)} · ${esc(x.quien)}</span><br>${esc(pesosTxt(x.detalle))}</div></div>`).join('') || vacio('Sin actividad.')}</section>`; }
  };

  // ---- ventanas
  function abrir(h) { $('#dlg').innerHTML = h; if (!$('#dlg').open) $('#dlg').showModal(); }
  const botones = t => `<p class="mal" role="alert"></p><div class="bts"><button type="button" class="sec" data-a="cerrar">Volver</button><button class="btn">${t}</button></div>`;
  const permisos = (r, c) => `<label>Permiso<select name="rol"><option value="cajero">Cajero: vende y cierra su caja</option><option value="admin"${r === 'admin' ? ' selected' : ''}>Administrador: todo</option></select></label><label>Subcomisión (para cajeros)<select name="comision"><option value="">Todas</option>${COMS.map(x => `<option${x === c ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
  function entregar(nombre, c, rol) {
    const id = (/\/s\/([\w-]+)\/exec/.exec(url) || [])[1], base = location.href.replace(/admin\/.*$/, ''), l = (rol === 'admin' ? base + 'admin/' : base) + (id && url !== FIJA ? '#p=' + id : '');
    abrir(`<h2>Clave de ${esc(nombre)}</h2><p>Copiala ahora: no se vuelve a mostrar.</p><div class="clave" id="cl">${esc(c)}</div><p class="k">Link para ${esc(nombre)}. Mandale el link y la clave por separado.</p><div class="link" id="li">${esc(l)}</div><div class="bts"><button class="sec" data-a="copiar" data-v="li">Copiar link</button><button class="sec" data-a="copiar" data-v="cl">Copiar clave</button><button class="btn" data-a="cerrar">Listo</button></div>`);
  }
  const A = {
    ir(v) { sec = v; pintar(); scrollTo(0, 0); cargar(); }, recargar() { cargar(); }, salir, cerrar() { $('#dlg').close(); }, otraurl() { url = ''; entrada(); },
    async copiar(v) { try { await navigator.clipboard.writeText($('#' + v).textContent); toast('Copiado'); } catch (e) { toast('No se pudo copiar. Mantené apretado el texto para copiarlo.'); } },
    nuevaclave() { abrir(`<form data-f="nuevaclave"><h2>Nueva clave</h2><label>De quién es<input name="nombre" required maxlength="40" autocomplete="off"></label>${permisos()}<label>Vence (opcional)<input name="vence" type="date"></label>${botones('Crear')}</form>`); },
    cambiar(v) { const k = D.claves.claves.find(k => k.id === v); abrir(`<form data-f="cambiar" data-v="${esc(v)}"><h2>${esc(k.nombre)}</h2>${permisos(k.rol, k.comision)}<label>Vence (vacío: nunca)<input name="vence" type="date" value="${esc(k.vence)}"></label><label class="chk"><input type="checkbox" name="renovar"> Darle una clave nueva (la anterior deja de andar)</label>${botones('Guardar')}</form>`); },
    cortar(v) { const k = D.claves.claves.find(k => k.id === v); abrir(`<form data-f="cortar" data-v="${esc(v)}"><h2>${k.activa ? 'Cortar' : 'Habilitar'} la clave de ${esc(k.nombre)}</h2><p>${k.activa ? 'Deja de mandar y recibir datos en el momento. Si vendió sin internet, esas ventas quedan guardadas en su dispositivo hasta que la habilites de nuevo.' : 'Vuelve a andar, y se mandan las ventas que hayan quedado guardadas en su dispositivo.'}</p>${botones(k.activa ? 'Cortar' : 'Habilitar')}</form>`); },
    mover(v) { const q = (D.stock.stock[com] || {})[v]; abrir(`<form data-f="mover" data-v="${esc(v)}"><h2>${esc(v)}</h2><p class="k">${esc(com)} · ${q == null ? 'sin cargar' : 'hay ' + num(q)}</p><label>Qué pasó<select name="tipo" id="tipo"><option value="compra">Compramos: suma</option><option value="conteo"${q == null ? ' selected' : ''}>Contamos: queda en esta cantidad</option><option value="pase">Pase a otra subcomisión</option></select></label><label id="pa" hidden>Se lo pasa a<select name="a">${COMS.filter(c => c !== com).map(c => `<option>${c}</option>`).join('')}</select></label><label>Cantidad<input name="cantidad" required inputmode="decimal" pattern="[0-9.]+(,[0-9]+)?" autocomplete="off"></label><label>Nota (opcional)<input name="nota" maxlength="100" autocomplete="off"></label>${botones('Guardar')}</form>`); },
    producto(v) { const p = D.productos.productos.find(p => p.producto === v) || { producto: '', categoria: '', precio: '', lugar: '', enCaja: true, comisiones: [], costo: null, minimo: null, base: '' }, c = [...new Set(D.productos.productos.map(p => p.categoria))]; abrir(`<form data-f="producto" data-v="${esc(v || '')}"><h2>${v ? esc(v) : 'Producto nuevo'}</h2>${v ? '' : '<label>Nombre<input name="producto" required maxlength="60" autocomplete="off"></label>'}<label>Precio<input name="precio" inputmode="numeric" pattern="[0-9.]*" value="${p.precio == null || p.precio === '' ? '' : num(p.precio)}"></label><label>Costo por unidad (opcional)<input name="costo" inputmode="numeric" pattern="[0-9.]*" value="${p.costo == null || p.costo === '' ? '' : num(p.costo)}"></label>${p.base ? '' : `<label>Mínimo para reponer (opcional)<input name="minimo" inputmode="decimal" pattern="[0-9.]*(,[0-9]+)?" value="${p.minimo == null || p.minimo === '' ? '' : num(p.minimo)}"></label>`}<fieldset><legend>Lo venden</legend>${COMS.map((x, i) => `<label class="chk"><input type="checkbox" name="c${i}"${!p.comisiones.length || p.comisiones.includes(x) ? ' checked' : ''}> ${x}</label>`).join('')}</fieldset><label>Categoría<input name="categoria" required maxlength="40" list="cats" value="${esc(p.categoria)}"></label><datalist id="cats">${c.map(x => `<option value="${esc(x)}">`).join('')}</datalist><label>Lugar, para separar los vales (opcional)<input name="lugar" maxlength="40" value="${esc(p.lugar)}"></label><label class="chk"><input type="checkbox" name="unoPorUnidad"${p.unoPorUnidad ? ' checked' : ''}> Siempre un vale por unidad</label><label class="chk"><input type="checkbox" name="enCaja"${p.enCaja ? ' checked' : ''}> Se vende en la caja</label>${botones('Guardar')}</form>`); }
  };
  const F = {
    async entrar(f) { if (f.url) url = f.url.trim(); clave = f.clave.trim(); await entrar(); },
    async nuevaclave(f) { const r = await pedir('admin.crearClave', { nombre: f.nombre, rol: f.rol, comision: f.comision, vence: f.vence }); entregar(f.nombre.trim(), r.clave, f.rol); cargar(true); },
    async cambiar(f, v) { const k = D.claves.claves.find(k => k.id === v), r = await pedir('admin.cambiarClave', { id: v, rol: f.rol, comision: f.comision, vence: f.vence, renovar: !!f.renovar }); if (r.clave) entregar(k.nombre, r.clave, f.rol); else { A.cerrar(); toast('Guardado'); } cargar(true); },
    async cortar(f, v) { const k = D.claves.claves.find(k => k.id === v); await pedir('admin.cambiarClave', { id: v, activa: !k.activa }); A.cerrar(); toast(k.activa ? 'Clave cortada' : 'Clave habilitada'); cargar(true); },
    async mover(f, v) { await pedir('admin.mover', { producto: v, comision: com, tipo: f.tipo, a: f.a, cantidad: dec(f.cantidad), nota: f.nota }); A.cerrar(); toast('Guardado en la planilla'); cargar(true); },
    async producto(f, v) { await pedir('admin.producto', { comisiones: COMS.filter((c, i) => f['c' + i]), costo: String(f.costo).replace(/\D/g, '') === '' ? '' : Number(String(f.costo).replace(/\D/g, '')), minimo: f.minimo === undefined ? undefined : f.minimo.trim() === '' ? '' : dec(f.minimo), producto: v || f.producto, nuevo: !v, precio: Number(String(f.precio).replace(/\D/g, '')), categoria: f.categoria, lugar: f.lugar, unoPorUnidad: !!f.unoPorUnidad, enCaja: !!f.enCaja }); A.cerrar(); toast('Guardado en la planilla'); cargar(true); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v); });
  document.addEventListener('input', e => { if (['precio', 'costo', 'cantidad', 'minimo'].includes(e.target.name)) miles(e.target, e); });
  document.addEventListener('change', e => { if (e.target.id === 'ev') { elegido = e.target.value; cargar(); } if (e.target.id === 'com') { com = e.target.value; pintar(); } if (e.target.id === 'tipo') $('#pa').hidden = e.target.value !== 'pase'; });
  document.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = f.querySelector('.btn'), m = f.querySelector('[role=alert]'); if (b.disabled) return; b.disabled = true; m.textContent = ''; try { await F[f.dataset.f](Object.fromEntries(new FormData(f)), f.dataset.v); } catch (x) { m.textContent = x.message; } b.disabled = false; });
  setInterval(() => { if (yo && sec === 'eventos' && document.visibilityState === 'visible' && !$('#dlg').open && document.activeElement.id !== 'ev') cargar(true); }, 30000);
  if (clave && url) { if (!retomar()) entrar(); } else entrada();
})();
