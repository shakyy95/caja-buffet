/* Lo mismo que hace la app de la tablet (window.Tablet), pero en un navegador común:
   guarda en el dispositivo, habla con la planilla e imprime por Bluetooth de bajo consumo. */
(() => {
  'use strict';
  const LL = 'buffet-caja', MIO = location.hostname === 'localhost';
  class Rechazo extends Error {}
  const pad = (n, l) => String(n).padStart(l, '0'), pesos = n => '$' + Math.round(n).toLocaleString('es-AR');

  // ---- guardado: se lee siempre del disco, así dos pestañas no se pisan
  const leer = () => { const d = JSON.parse(localStorage.getItem(LL) || '{}'); return Object.assign({ cfg: {}, ids: {}, productos: [], catalogo: 0, eventos: [], locales: [], ventas: [] }, d); };
  const guardar = d => { try { localStorage.setItem(LL, JSON.stringify(d)); } catch (e) { throw new Rechazo('No hay lugar para guardar en este dispositivo.'); } };
  const cambiar = f => { const d = leer(), r = f(d); guardar(d); return r; };
  const disp = () => { let i = localStorage.getItem(LL + '-id'); if (!i) { i = 'web-' + crypto.randomUUID().slice(0, 8); localStorage.setItem(LL + '-id', i); } return i; };
  const FIJA = 'https://script.google.com/macros/s/AKfycbxES_BUUisJtohqTUSs2rLSKjL2NBYuSkfOI56UQ9dMFR5YG880OHB3Ha6yLAaEKvOm/exec';   // la pone armar-web.py desde puente/direccion.txt
  const cfg = d => Object.assign({ agrupar: 'retiro', unidad: false, escudo: false, macNombre: 'Sin elegir', mac: '', url: FIJA, clave: '', quien: '', rol: '', comision: '', cortada: '' }, d.cfg);

  // ---- vales: igual que Vales.java
  const W = 32, ALTOS = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0';
  const cp850 = s => [...s].map(c => { if ('–—−'.includes(c)) c = '-'; if ('“”'.includes(c)) c = '"'; if ('‘’'.includes(c)) c = "'"; const n = c.charCodeAt(0); if (n < 32) return 32; if (n < 127) return n; const k = ALTOS.indexOf(c); return k < 0 ? 63 : k + 128; });
  const codigo = (caja, n) => 'C' + caja + '-' + pad(n, 4);
  function armar(items, agrupar, porUnidad) {
    const g = new Map(), r = [];
    for (const i of items) { if (i.cant <= 0) continue; const k = agrupar === 'junto' ? '' : agrupar === 'categoria' ? i.categoria : i.retiro; if (!g.has(k)) g.set(k, []); g.get(k).push(i); }
    for (const [k, l] of g) {
      const v = [], sueltos = [], titulo = agrupar === 'categoria' ? k : '';
      for (const i of l) if (!porUnidad && !i.siempreUnidad) v.push(i); else for (let n = 1; n <= i.cant; n++) sueltos.push({ titulo, unidad: true, items: [i] });
      if (v.length) r.push({ titulo, unidad: false, items: v });
      r.push(...sueltos);
    }
    return r;
  }
  function cortar(s, ancho) {
    const r = []; let l = '';
    for (let p of s.trim().split(/\s+/)) { while (p.length > ancho) { if (l) { r.push(l); l = ''; } r.push(p.slice(0, ancho)); p = p.slice(ancho); } if (!l) l = p; else if (l.length + 1 + p.length <= ancho) l += ' ' + p; else { r.push(l); l = p; } }
    if (l || !r.length) r.push(l); return r;
  }
  const CLUB = 'GRANADEROS ATLETIC CLUB', esp = n => ' '.repeat(Math.max(0, n));
  const pie = (h, n) => { const c = codigo(h.caja, h.venta) + '-' + n + ' · ' + h.hora; if (!h.reimpresion) return 'Vale ' + c; const s = 'REIMPRESIÓN · Vale ' + c; return s.length > 42 ? 'REIMPRESIÓN · ' + c : s; };
  function bytes(vales, h, escudo) {
    const o = [], N = vales.length, c = (...b) => { for (const x of b) o.push(x); }, p = s => { for (const x of cp850(s)) o.push(x); }, t = s => { p(s); o.push(10); }, al = n => c(27, 97, n), neg = b => c(27, 69, b ? 1 : 0), tam = n => c(29, 33, n), may = s => s.trim().toLocaleUpperCase('es-AR');
    const fila = (s, an, alto, centro, franja) => {   // un renglón entre los bordes del recuadro
      const libre = W - 2 - s.length * an, izq = centro ? libre >> 1 : 0;
      tam(alto - 1); p('║'); if (franja) c(29, 66, 1); p(esp(izq)); tam((an - 1) << 4 | (alto - 1)); p(s); tam(alto - 1); p(esp(libre - izq)); if (franja) c(29, 66, 0); t('║'); tam(0);
    };
    c(27, 64, 28, 46, 27, 116, 2); if (escudo) for (const x of escudo) o.push(x);
    vales.forEach((v, i) => {
      const n = i + 1, num = N > 1 ? n + '/' + N + ' ' : '', club = num.length > 5 ? 'GRANADEROS' : CLUB; al(0); c(27, 51, 24); neg(true); t('╔' + '═'.repeat(W - 2) + '╗');
      fila(' ' + club + esp(W - 3 - club.length - num.length) + num, 1, 1, false, true); if (v.titulo) fila(v.titulo.slice(0, W - 4), 1, 1, true, false);
      if (v.unidad) { const s = may(v.items[0].nombre), x = s.length <= 10 ? 3 : 2; cortar(s, (W - 2) / x).forEach(l => fila(l, x, x, true, false)); }
      else for (const x of v.items) fila((' ' + x.cant + ' x ' + may(x.nombre)).slice(0, W - 2), 1, 2, false, false);
      t('╚' + '═'.repeat(W - 2) + '╝'); neg(false); al(1); c(27, 77, 1); t(pie(h, n)); c(27, 77, 0); al(0); c(27, 50); if (n < N) t('- '.repeat(W / 2));
    });
    c(27, 100, 3); return new Uint8Array(o);
  }

  // ---- novedades para la página
  let cola = []; const novedad = o => cola.push(o);
  let ev = null, caja = null;

  // ---- ticketera (Bluetooth de bajo consumo)
  const SV = '49535343-fe7d-4ae5-8fa9-9fafd205e455', ESC = '49535343-8841-43f4-a8d4-ecbe34729bb3', NOT = '49535343-1e4d-4bd9-ba61-23c647249616';
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  const tope = (p, ms, m) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Rechazo(m)), ms); })]).finally(() => clearTimeout(t)); };
  let aparato = null, escudo = null;
  async function elegir() {
    if (!navigator.bluetooth) throw new Rechazo('Este navegador no puede imprimir. Usá Chrome en un Android o en una compu.');
    try { aparato = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Printer' }, { services: [0x18f0] }, { services: [SV] }], optionalServices: [SV] }); }
    catch (e) { throw new Rechazo(e.name === 'NotFoundError' ? 'No se eligió la ticketera.' : 'No se pudo usar el Bluetooth. Fijate que esté prendido y con permiso.'); }
    cambiar(d => { d.cfg.mac = aparato.id; d.cfg.macNombre = aparato.name || 'Ticketera'; }); novedad({ t: 'cfg' }); return aparato;
  }
  async function enviar(datos) {
    let env = 0;
    try {
      if (!aparato && navigator.bluetooth && navigator.bluetooth.getDevices) { const id = leer().cfg.mac; aparato = (await navigator.bluetooth.getDevices()).find(x => x.id === id) || null; }
      if (!aparato) await elegir();
      let ch, sv;
      for (let n = 0; ; n++) try { const g = await tope(aparato.gatt.connect(), 15000, 'La ticketera no contesta. Fijate que esté prendida y cerca.'); sv = await tope(g.getPrimaryService(SV), 10000, 'La ticketera no contesta.'); ch = await sv.getCharacteristic(ESC); break; }
        catch (e) { aparato.gatt.disconnect(); if (n) throw new Rechazo('No se pudo conectar con la ticketera. Fijate que esté prendida, cerca y que no la esté usando otro dispositivo.'); await dormir(800); }
      let resp = null, no = null; try { no = await sv.getCharacteristic(NOT); await no.startNotifications(); no.addEventListener('characteristicvaluechanged', e => { resp = e.target.value.getUint8(0); }); } catch (e) { no = null; }
      const papel = async () => { if (!no) return; resp = null; await ch.writeValueWithResponse(new Uint8Array([16, 4, 4])); for (let i = 0; i < 15 && resp === null; i++) await dormir(100); if (resp !== null && resp & 0x60) throw new Rechazo(env ? 'La ticketera se quedó sin papel.' : 'La ticketera no tiene papel.'); };
      await papel();
      while (env < datos.length) { const p = datos.slice(env, env + 100); await tope(ch.writeValueWithResponse(p), 10000, 'La ticketera dejó de recibir.'); env += p.length; }
      await dormir(1200); await papel();
    } catch (e) { const f = new Rechazo(e instanceof Rechazo ? e.message : env ? 'Se cortó la conexión con la ticketera.' : 'Falló la ticketera.'); f.parcial = env > 0; throw f; }
    finally { if (aparato && aparato.gatt.connected) aparato.gatt.disconnect(); }
  }
  let turno = Promise.resolve(); const enTurno = f => (turno = turno.then(f, f));   // un envío a la ticketera por vez
  const escudoListo = fetch('escudo.bin').then(r => r.arrayBuffer()).then(b => { escudo = new Uint8Array(b); }).catch(() => {});
  function trabajo(k, v, reimp) { const c = cfg(leer()); return bytes(armar(v.items, v.agrupar, v.porUnidad), { caja: k, venta: v.numero, hora: cuando(v.hora), reimpresion: reimp }, c.escudo ? escudo : null); }
  function imprimir(v, reimp) {
    const k = caja.numero, cod = codigo(k, v.numero);
    enTurno(async () => { try { await escudoListo; await enviar(trabajo(k, v, reimp)); cambiar(d => { const x = d.ventas.find(x => x.id === v.id); if (x) x.impresa = true; }); novedad({ t: 'impresion', id: v.id, codigo: cod, ok: true }); } catch (f) { novedad({ t: 'impresion', id: v.id, codigo: cod, ok: false, error: f.message, parcial: !!f.parcial }); } });
  }

  // ---- planilla
  async function pedirP(op, datos, otra) {   // otra: clave de un administrador, sólo para este pedido
    const c = cfg(leer()); if (!c.url || !c.clave) throw new Rechazo('Falta cargar la dirección y la clave en Ajustes, Conexión.');
    let u; try { u = new URL(c.url); } catch (e) { throw new Rechazo('La dirección no es válida.'); }
    if (!(u.protocol === 'https:' && u.hostname === 'script.google.com') && !(MIO && u.hostname === 'localhost')) throw new Rechazo('La dirección tiene que empezar con https://script.google.com/');
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 45000); let s;
    try { const o = { cache: 'no-store', credentials: 'omit', signal: corte.signal }; if (datos) Object.assign(o, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({}, datos, { op, clave: otra || c.clave, dispositivo: disp() })) }); else { u.searchParams.set('op', op); u.searchParams.set('clave', c.clave); }
      s = await (await fetch(u, o)).text(); } catch (e) { throw new Error('No hay conexión con la planilla. Revisá internet y la dirección.'); } finally { clearTimeout(t); }
    let j; try { j = JSON.parse(s); } catch (e) { throw new Rechazo('La dirección no contestó como la planilla. Revisá la URL /exec y que esté publicada para cualquier usuario.'); }
    if (!otra && (j.ok ? j.yo || c.cortada : j.codigo === 'clave')) cambiar(d => { d.cfg.cortada = j.ok ? '' : j.error; if (j.yo) { d.cfg.quien = String(j.yo.nombre); d.cfg.rol = String(j.yo.rol); d.cfg.comision = String(j.yo.comision || ''); } });
    if (!j.ok) throw new Rechazo(j.error || 'La planilla rechazó el pedido.'); return j;
  }
  const fechaAr = s => /^\d{4}-\d\d-\d\d/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : String(s || '');
  async function catalogo(pedido) {
    const a = (await (pedido || pedirP('catalogo'))).productos; if (!Array.isArray(a) || !a.length) throw new Rechazo('La planilla no mandó productos.'); const sin = [], l = [];
    for (const o of a) { const nombre = String(o.producto || '').trim(), precio = Math.round(Number(o.precio)); if (!nombre) continue; if (!(precio > 0)) { sin.push(nombre); continue; } l.push({ nombre, precio, categoria: String(o.categoria || 'Otros').trim(), retiro: String(o.lugar || '').trim() || 'Barra', unidad: o.unoPorUnidad === true, comisiones: (o.comisiones || []).join('|') }); }
    if (!l.length) throw new Rechazo('Ningún producto de la planilla tiene precio.');
    const cats = [...new Set(l.map(p => p.categoria))]; l.sort((a, b) => cats.indexOf(a.categoria) - cats.indexOf(b.categoria));
    cambiar(d => { for (const p of l) p.id = d.ids[p.nombre] || (d.ids[p.nombre] = Object.keys(d.ids).length + 1); d.productos = l; d.catalogo = Date.now(); }); return sin.join(', ');
  }
  async function eventos() {
    const a = (await pedirP('eventos')).eventos; if (!Array.isArray(a)) throw new Rechazo('La planilla no mandó la lista de eventos.');
    cambiar(d => { d.eventos = a.filter(e => e.id).map(e => ({ id: String(e.id), nombre: String(e.nombre || ''), comision: String(e.comision || ''), fecha: fechaAr(String(e.fecha || '')), cajas: (e.cajas || []).map(c => ({ numero: Number(c.caja), abierta: !/^cerr/i.test(c.estado || ''), dispositivo: String(c.dispositivo || ''), atiende: String(c.atiende || '') })) })); });
  }
  const pend = d => d.ventas.filter(v => !v.enviada || (v.anulada && !v.anulEnviada)).length + d.locales.filter(k => k.cerrada && !k.cierreEnviado).length;
  let error = '';
  async function vaciar() {   // ventas, después anulaciones, después cierres
    error = ''; let aviso = null;
    try {
      for (;;) {
        const l = leer().ventas.filter(v => !v.enviada).slice(0, 20); if (!l.length) break;
        const r = await pedirP('ventas', { ventas: l.map(v => ({ id: v.id, ticket: codigo(v.caja, v.numero), fecha: new Date(v.hora).toISOString(), evento: v.evento, comision: v.comision, caja: v.caja, atiende: v.atiende, dispositivo: disp(), efectivo: v.efectivo, transferencia: v.transferencia, pagoCon: v.pagaCon, items: v.items.map(i => ({ producto: i.nombre, cantidad: i.cant, precio: i.precio })) })) });
        const ok = new Set((r.cargadas || []).map(String)), n = l.filter(v => ok.has(v.id)).length; cambiar(d => d.ventas.forEach(v => { if (ok.has(v.id)) v.enviada = true; }));
        if (n < l.length) { error = 'La planilla no confirmó ' + (l.length - n) + ' ventas. ' + (r.error || ''); if (!n) break; }
      }
      for (const v of leer().ventas.filter(v => v.enviada && v.anulada && !v.anulEnviada)) { await pedirP('anular', { id: v.id }); cambiar(d => { d.ventas.find(x => x.id === v.id).anulEnviada = true; }); }
      const d = leer(); for (const k of d.locales.filter(k => k.cerrada && !k.cierreEnviado && !d.ventas.some(v => v.cajaId === k.id && (!v.enviada || (v.anulada && !v.anulEnviada))))) {
        const r = await pedirP('cerrarCaja', { evento: k.evento.id, caja: k.numero, contado: k.contado }); cambiar(d => { d.locales.find(x => x.id === k.id).cierreEnviado = true; });
        if (r.esperado != null && Math.round(r.esperado) !== k.esperado) aviso = 'Caja ' + k.numero + ': la planilla espera ' + pesos(r.esperado) + ' y este dispositivo ' + pesos(k.esperado) + '. Revisalo.';
      }
      cambiar(d => { const vie = new Set(d.locales.filter(k => k.cierreEnviado && k.cerrada < Date.now() - 60 * 864e5).map(k => k.id)); d.ventas = d.ventas.filter(v => !vie.has(v.cajaId)); d.locales = d.locales.filter(k => !vie.has(k.id)); });   // lo cerrado y enviado hace más de 60 días ya está en la planilla
    } catch (e) { error = e instanceof Rechazo ? e.message : 'Sin conexión con la planilla.'; throw e; }
    return aviso;
  }
  let red = Promise.resolve(), mandando = false; const enRed = f => (red = red.then(f, f));   // un pedido por vez
  function mandar() {
    const d = leer(), c = cfg(d); if (mandando || !c.url || !c.clave || !pend(d)) return; mandando = true;
    enRed(async () => { let a = null; try { a = await vaciar(); } catch (e) { } mandando = false; novedad({ t: 'red', pendientes: pend(leer()), error }); if (a) novedad({ t: 'cierre', m: a }); });
  }
  const remoto = {
    async actualizar() { const c = pedirP('catalogo'); c.catch(() => { }); await eventos(); return { sin: await catalogo(c) }; },
    async crear(p) { await pedirP('crearEvento', { id: p.id, nombre: p.nombre, comision: p.comision, fecha: p.dia, dispositivo: disp() }); cambiar(d => { d.eventos = d.eventos.filter(e => e.id !== p.id).concat({ id: p.id, nombre: p.nombre, comision: p.comision, fecha: fechaAr(p.dia), cajas: [] }); }); },
    async abrir(p) {
      await pedirP('abrirCaja', { evento: p.evento, caja: p.caja, dispositivo: disp(), atiende: p.atiende, fondo: p.fondo });
      cambiar(d => { const e = evento(d, p.evento); let k = d.locales.find(k => k.evento.id === e.id && k.numero === p.caja); if (k && k.cerrada) throw new Rechazo('Esa caja ya se cerró en este dispositivo.');
        if (!k) d.locales.push(k = { id: crypto.randomUUID(), evento: { id: e.id, nombre: e.nombre, comision: e.comision, fecha: e.fecha }, numero: p.caja, atiende: p.atiende, fondo: p.fondo, cerrada: 0 }); const x = d.eventos.find(x => x.id === e.id); if (x) x.cajas = x.cajas.filter(c => c.numero !== p.caja).concat({ numero: p.caja, abierta: true, dispositivo: disp(), atiende: p.atiende }); });
      try { await catalogo(); } catch (e) { }
    },
    async anularCon(p) {
      await vaciar(); const v = leer().ventas.find(v => v.id === p.id); if (!v || v.anulada) return; await pedirP('anular', { id: p.id }, p.clave);
      cambiar(d => { const x = d.ventas.find(x => x.id === p.id); x.anulada = true; x.anulEnviada = true; });
    },
    async cerrarEvento(p) { await vaciar(); const d = leer(); if (d.ventas.some(v => v.evento === p.evento && (!v.enviada || (v.anulada && !v.anulEnviada))) || d.locales.some(k => k.evento.id === p.evento && k.cerrada && !k.cierreEnviado)) throw new Rechazo('Todavía hay ventas o cierres de este evento sin enviar. ' + error); await pedirP('cerrarEvento', { evento: p.evento }); cambiar(d => { d.eventos = d.eventos.filter(e => e.id !== p.evento); }); }
  };

  // ---- lo que se resuelve en el dispositivo
  const hora = t => { const d = new Date(t); return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2); };
  const cuando = t => { const d = new Date(t); return pad(d.getDate(), 2) + '/' + pad(d.getMonth() + 1, 2) + ' ' + hora(t); };
  const dia = d => d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
  function enCurso(d) { const l = d.eventos.slice(); for (const k of d.locales) if (!k.cerrada && !l.some(e => e.id === k.evento.id)) l.push(Object.assign({ cajas: [] }, k.evento)); return l; }
  function evento(d, id) { const e = enCurso(d).find(e => e.id === id); if (!e) throw new Rechazo('El evento ya no está abierto.'); return e; }
  function cajas(d, e) {
    const m = new Map(); for (const c of e.cajas || []) m.set(c.numero, { numero: c.numero, atiende: c.atiende, abierta: c.abierta, local: false, mia: c.dispositivo === disp() });
    for (const k of d.locales) if (k.evento.id === e.id) { const q = m.get(k.numero); m.set(k.numero, { id: k.id, numero: k.numero, atiende: k.atiende, fondo: k.fondo, abierta: !k.cerrada && !(q && !q.abierta), local: true, mia: true }); }
    return [...m.values()].sort((a, b) => a.numero - b.numero);
  }
  function items(d, l) { const r = [], m = new Map(l.map(i => [Number(i.id), i.cant])); for (const p of d.productos) if (m.has(p.id)) { r.push({ nombre: p.nombre, cant: m.get(p.id), precio: p.precio, categoria: p.categoria, retiro: p.retiro, siempreUnidad: p.unidad }); m.delete(p.id); } if (m.size) throw new Rechazo('Cambió la lista de productos. Revisá el pedido.'); return r; }
  const venta = v => ({ id: v.id, codigo: codigo(v.caja, v.numero), evento: ev.nombre, comision: v.comision, caja: v.caja, hora: hora(v.hora), cuando: cuando(v.hora), medio: v.medio, total: v.efectivo + v.transferencia, efectivo: v.efectivo, transferencia: v.transferencia, impresa: !!v.impresa, anulada: !!v.anulada, enviada: !!v.enviada, items: v.items, vales: armar(v.items, v.agrupar, v.porUnidad) });
  const sumas = (d, id) => { const l = d.ventas.filter(v => v.cajaId === id && !v.anulada); return { tickets: l.length, efectivo: l.reduce((a, v) => a + v.efectivo, 0), transferencia: l.reduce((a, v) => a + v.transferencia, 0) }; };
  const abierta = d => { const k = caja && d.locales.find(k => k.id === caja.id); if (!k || k.cerrada) throw new Rechazo('La caja está cerrada.'); return k; };
  const local = {
    estado() { const d = leer(), c = cfg(d), t = new Date(d.catalogo); return { dispositivo: disp(), conectado: !!(c.url && c.clave), pendientes: pend(d), error, hoy: dia(new Date()), catalogo: d.catalogo ? pad(t.getDate(), 2) + '/' + pad(t.getMonth() + 1, 2) + ' ' + hora(d.catalogo) : 'nunca', productos: d.productos, eventos: enCurso(d).map(e => ({ id: e.id, nombre: e.nombre, comision: e.comision, fecha: e.fecha, cajas: cajas(d, e) })), cfg: Object.assign(c, { tieneClave: !!c.clave, clave: undefined }) }; },
    vales(p) { const d = leer(), c = cfg(d); return { vales: armar(items(d, p.items), c.agrupar, c.unidad) }; },
    id: () => ({ id: crypto.randomUUID() }),
    cfg(p) { cambiar(d => { d.cfg[p.k] = p.v; if (p.k === 'clave') d.cfg.quien = d.cfg.rol = d.cfg.comision = d.cfg.cortada = ''; }); },
    entrar(p) { const d = leer(), e = evento(d, p.evento), c = cajas(d, e).find(c => c.numero === p.caja && c.local && c.abierta); if (!c) throw new Rechazo('Esa caja no está abierta en este dispositivo.'); ev = { id: e.id, nombre: e.nombre, comision: e.comision }; caja = c; return { evento: ev, caja: { numero: c.numero, atiende: c.atiende, fondo: c.fondo } }; },
    dejar() { ev = caja = null; },
    vender(p) {
      const v = cambiar(d => {
        const k = abierta(d), c = cfg(d); if (c.cortada) throw new Rechazo(c.cortada); const l = items(d, p.items), t = l.reduce((a, i) => a + i.cant * i.precio, 0); if (!l.length || t !== p.total) throw new Rechazo('Cambiaron los precios. Revisá el total y cobrá de nuevo.');
        const tr = p.medio === 'T' ? t : p.medio === 'M' ? p.transferencia : 0, ef = t - tr; if (p.medio === 'M' && (tr <= 0 || tr >= t)) throw new Rechazo('Revisá cuánto va por transferencia.'); if (p.medio !== 'T' && p.pagaCon < ef) throw new Rechazo('Falta plata.');
        let ms = Date.now(); while (d.ventas.some(v => v.id === disp() + '-' + ms)) ms++;
        const v = { id: disp() + '-' + ms, cajaId: k.id, evento: ev.id, comision: ev.comision, caja: k.numero, atiende: k.atiende, numero: 1 + d.ventas.reduce((a, v) => v.evento === ev.id && v.caja === k.numero ? Math.max(a, v.numero) : a, 0), hora: Date.now(), medio: p.medio, efectivo: ef, transferencia: tr, pagaCon: p.medio === 'T' ? 0 : p.pagaCon, agrupar: c.agrupar, porUnidad: c.unidad, items: l };
        d.ventas.push(v); return v;
      });
      imprimir(v, false); mandar(); return { venta: venta(v) };
    },
    ventas() { const d = leer(), e = Object.assign({ cajas: [] }, enCurso(d).find(e => e.id === ev.id) || ev); return Object.assign({ ventas: d.ventas.filter(v => v.cajaId === caja.id).sort((a, b) => b.numero - a.numero).map(venta), cajas: cajas(d, e).map(c => { const s = c.local ? sumas(d, c.id) : null; return { numero: c.numero, atiende: c.atiende, abierta: c.abierta, mia: c.local, total: s ? s.efectivo + s.transferencia : 0 }; }) }, sumas(d, caja.id)); },
    imprimir(p) { const v = leer().ventas.find(v => v.id === p.id && !v.anulada); if (!v) throw new Rechazo('No se encontró la venta.'); imprimir(v, !!v.impresa); },
    anular(p) { cambiar(d => { abierta(d); if (cfg(d).rol === 'cajero') throw new Rechazo('Para anular hace falta la clave de un administrador.'); const v = d.ventas.find(v => v.id === p.id); if (v) v.anulada = true; }); mandar(); },
    cerrar(p) { cambiar(d => { const k = abierta(d); k.cerrada = Date.now(); k.contado = p.contado; k.esperado = k.fondo + sumas(d, k.id).efectivo; }); mandar(); },
    prueba() { const v = { numero: 0, hora: Date.now(), agrupar: 'retiro', porUnidad: false, items: [{ nombre: 'No válido', cant: 2, categoria: 'Prueba', retiro: 'Parrilla', siempreUnidad: false }, { nombre: 'Prueba', cant: 1, categoria: 'Prueba', retiro: 'Parrilla', siempreUnidad: true }] }; enTurno(async () => { try { await escudoListo; await enviar(trabajo(0, v, false)); novedad({ t: 'aviso', m: 'La ticketera recibió el vale de prueba.' }); } catch (e) { novedad({ t: 'aviso', m: e.message }); } }); },
    elegir() { elegir().then(a => novedad({ t: 'aviso', m: 'Ticketera elegida: ' + a.name }), e => novedad({ t: 'aviso', m: e.message })); },
    teclado() { }, minimizar() { }
  };
  window.Tablet = {
    web: true,
    ya(op, s) { try { if (!local[op]) throw new Rechazo('Pedido desconocido: ' + op); return JSON.stringify(Object.assign({ ok: true }, local[op](JSON.parse(s)))); } catch (e) { return JSON.stringify({ ok: false, error: e instanceof Rechazo ? e.message : 'Error interno: ' + e.message }); } },
    pedir(n, op, s) { enRed(async () => { let r; try { r = Object.assign({ ok: true }, await remoto[op](JSON.parse(s))); } catch (e) { r = { ok: false, error: e.message }; } novedad(Object.assign(r, { t: 'resp', n })); mandar(); }); },
    novedades() { const l = cola; cola = []; return JSON.stringify(l); }
  };
  // El link que se le pasa a cada persona trae la planilla (#p=…). Nunca cambia una ya cargada: un link ajeno no puede desviar las claves.
  const lk = /^#p=([\w-]{20,200})$/.exec(location.hash); if (lk && !FIJA && !leer().cfg.url) cambiar(d => { d.cfg.url = 'https://script.google.com/macros/s/' + lk[1] + '/exec'; }); if (lk) history.replaceState(null, '', location.pathname);
  if (MIO) window.Prueba = { bytes, armar };
  setInterval(mandar, 30000); addEventListener('online', mandar); setTimeout(mandar, 4000);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  let luz = null; const despierta = () => { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { luz = l; }).catch(() => {}); }; document.addEventListener('visibilitychange', despierta); despierta();
})();
