// Pantallas de la caja. ES5 a propósito: corre en el WebKit de Android 4.2.
// T.ya(op,json) contesta en el momento; T.pedir(n,op,json) contesta después por T.novedades().
(function () {
  var T = window.Tablet, WEB = !!T.web, ACA = WEB ? 'este dispositivo' : 'esta tablet', D = null, S = { paso: 'evento', ev: null, sel: 0, com: 'Fútbol Mayor', nombre: '', fecha: null, idNuevo: null, atiende: '', fondo: '', est: '', mal: false, ev0: null, caja: null, vista: 'vender', tab: 'prod', cat: 'Todo', q: '', pedido: {} };
  var pago = null, venta = null, esperas = {}, nEsp = 0, cerrable = true;
  var DIB = ['Gaseosa 500 cc', 'Gaseosa vidrio', 'Vaso de gaseosa', 'Jarra de gaseosa', 'Agua chica', 'Agua grande', 'Agua saborizada', 'Lata de cerveza', 'Agua caliente', 'Botella de vino', 'Jarra de vino', 'Vino Santa Julia + soda', 'Vino Valentín + soda', 'Terma + soda', 'Vaso de fernet', 'Jarra de fernet', 'Choripán', 'Hamburguesa'];
  var COMS = ['Directiva', 'Fútbol Mayor', 'Fútbol Infantil', 'Patín'], GR = [['junto', 'Todo junto'], ['retiro', 'Por lugar'], ['categoria', 'Por categoría']];

  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pesos(n) { return (n < 0 ? '-' : '') + '$' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.'); }
  function miles(v) { v = num(v); return v == null ? '' : pesos(v).slice(1); }
  function puntos(t) {   // pone el punto de miles mientras se escribe, sin mover el cursor de lugar
    var v = miles(t.value), der, p = v.length; if (v === t.value) return; der = t.value.slice(t.selectionEnd).replace(/\D/g, '').length; t.value = v;
    while (der > 0 && p > 0) { p--; if (v.charAt(p) !== '.') der--; } if (v.charAt(p - 1) === '.') p--; try { t.setSelectionRange(p, p); } catch (e) { }
  }
  function num(v) { v = String(v).replace(/\D/g, '').slice(0, 8); return v === '' ? null : parseInt(v, 10); }
  function llano(s) { return String(s).toLowerCase().replace(/[áàä]/g, 'a').replace(/[éè]/g, 'e').replace(/[íì]/g, 'i').replace(/[óò]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n'); }
  function ver(id, si) { var e = $(id); if (si) e.classList.remove('no'); else e.classList.add('no'); }
  function on(b) { return b ? ' on' : ''; }
  function ya(op, d) { var r = JSON.parse(String(T.ya(op, JSON.stringify(d || {})))); if (!r.ok) { aviso(r.error); return null; } return r; }
  function pedir(op, d, txt, fin, mal) { var n = ++nEsp; esperas[n] = { fin: fin, mal: mal, tapa: !!txt }; if (txt) { $('esperat').innerHTML = esc(txt); ver('espera', true); } T.pedir(n, op, JSON.stringify(d || {})); }
  function aviso(t) { $('toast').innerHTML = '<span>' + esc(t) + '</span>'; ver('toast', true); clearTimeout(aviso.t); aviso.t = setTimeout(function () { ver('toast', false); }, Math.max(2200, String(t).length * 60)); }
  function sinTeclado() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); T.ya('teclado', '{}'); }
  function datos() {   // con una caja abierta quedan sólo los productos de la subcomisión del evento
    var r = ya('estado'); if (!r) return; D = r; if (COMS.indexOf(D.cfg.comision) >= 0) S.com = D.cfg.comision;
    if (S.caja) D.productos = D.productos.filter(function (p) { return !p.comisiones || p.comisiones.split('|').indexOf(S.ev0.comision) >= 0; });
  }

  // ---- productos
  function dibujo(nom, cat) {
    var i = DIB.indexOf(nom), l = llano(nom);
    if (i < 0) for (var k = 0; k < DIB.length; k++) if (llano(DIB[k]) === l) i = k;
    if (i < 0) i = /hamburg/.test(l) ? 17 : /chori|pancho|sand|lomito/.test(l) ? 16 : /fernet/.test(l) ? (/jarra/.test(l) ? 15 : 14) : /vino/.test(l) ? (/jarra/.test(l) ? 10 : 9) : /cerveza|lata/.test(l) ? 7 : /agua|soda/.test(l) ? 4 : /jarra/.test(l) ? 3 : /vaso/.test(l) ? 2 : /comida/.test(llano(cat)) ? 16 : /vino|trago/.test(llano(cat)) ? 9 : 0;
    return '<img src="img/p' + i + '.png">';
  }
  function tinte(cat) { var c = llano(cat); return /vino|trago/.test(c) ? 'c1' : /comida/.test(c) ? 'c2' : 'c0'; }
  function prod(nom) { for (var i = 0; i < D.productos.length; i++) if (D.productos[i].nombre === nom) return D.productos[i]; return null; }
  function items() { var r = []; D.productos.forEach(function (p) { var c = S.pedido[p.id]; if (c > 0) r.push({ id: p.id, nombre: p.nombre, cant: c, precio: p.precio, categoria: p.categoria }); }); return r; }
  function total() { return items().reduce(function (a, i) { return a + i.cant * i.precio; }, 0); }
  function unidades() { return items().reduce(function (a, i) { return a + i.cant; }, 0); }
  function pedidoJs() { return items().map(function (i) { return { id: i.id, cant: i.cant }; }); }
  function eventoDe(id) { for (var i = 0; i < D.eventos.length; i++) if (D.eventos[i].id === id) return D.eventos[i]; return null; }
  function cajaDe(e, n) { for (var i = 0; i < e.cajas.length; i++) if (e.cajas[i].numero === n) return e.cajas[i]; return null; }

  // ---- marco
  function pintar() {
    var suelto = !S.caja && S.vista === 'ajustes', app = !!S.caja || suelto;
    ver('app', app); ver('start', !app); if (!app) { inicio(); return; }
    ['vender', 'ventas', 'ajustes'].forEach(function (v) { ver('v-' + v, S.vista === v); });
    $('acc').innerHTML = suelto ? '<div class="mini" data-a="salirajustes">Volver</div>' : '<div class="mini" data-a="cierre">Cerrar caja</div>';
    $('tabs').innerHTML = [['vender', 'Vender'], ['ventas', 'Ventas'], ['ajustes', 'Ajustes']].map(function (t) { return '<div class="' + on(S.vista === t[0]) + '" data-a="vista" data-v="' + t[0] + '">' + t[1] + '</div>'; }).join(''); ver('tabs', !suelto);
    quien(); if (S.vista === 'vender') vender(); else if (S.vista === 'ventas') ventas(); else ajustes();
  }
  function quien() {
    var p = D.pendientes ? '<span class="pend"> · ' + D.pendientes + ' sin enviar</span>' : '';
    $('who').innerHTML = S.caja ? '<b>' + esc(S.ev0.nombre) + '</b><span class="chip">' + esc(S.ev0.comision) + '</span><span>Caja ' + S.caja.numero + ' · ' + esc(S.caja.atiende) + '</span>' + p : p;
  }

  // ---- vender
  function vender() { pildoras(); grilla(); pedido(); }
  function pildoras() {
    var cs = ['Todo']; D.productos.forEach(function (p) { if (cs.indexOf(p.categoria) < 0) cs.push(p.categoria); }); if (cs.indexOf(S.cat) < 0) S.cat = 'Todo';
    $('pills').innerHTML = cs.map(function (c) { return '<div class="pill' + on(c === S.cat) + '" data-a="cat" data-v="' + esc(c) + '">' + esc(c) + '<small>' + D.productos.filter(function (p) { return c === 'Todo' || p.categoria === c; }).length + '</small></div>'; }).join('');
  }
  function grilla() {
    var q = llano(S.q).trim(), l = D.productos.filter(function (p) { return (S.cat === 'Todo' || p.categoria === S.cat) && (!q || llano(p.nombre).indexOf(q) >= 0); });
    $('grid').innerHTML = l.map(function (p) { var n = S.pedido[p.id] || 0; return '<div class="celda"><div class="card' + (n ? ' sel' : '') + (p.nombre.length < 17 ? ' corto' : '') + '" id="p' + p.id + '" data-a="mas" data-v="' + p.id + '"><div class="img ' + tinte(p.categoria) + '">' + dibujo(p.nombre, p.categoria) + '</div><b>' + esc(p.nombre) + '</b><i>' + pesos(p.precio) + '</i><span class="place">' + esc(p.retiro) + '</span><span class="badge' + (n ? '' : ' no') + '">' + n + '</span></div></div>'; }).join('') || '<div class="nota">' + (D.productos.length ? 'No hay productos con ese nombre.' : 'No hay productos para ' + esc(S.ev0.comision) + '. Se cargan en la administración.') + '</div>';
  }
  function marcar(id) { var e = $('p' + id), n = S.pedido[id] || 0; if (!e) return; var b = e.querySelector('.badge'); b.innerHTML = n; if (n) { e.classList.add('sel'); b.classList.remove('no'); } else { e.classList.remove('sel'); b.classList.add('no'); } }
  function cambiar(id, d) { var n = (S.pedido[id] || 0) + d; if (n > 99) return; if (n > 0) S.pedido[id] = n; else delete S.pedido[id]; marcar(id); pedido(); }
  function nVales(n) { return n ? 'Se imprime' + (n > 1 ? 'n' : '') + ' ' + n + ' vale' + (n > 1 ? 's' : '') : ''; }
  function pedido() {
    var it = items(), u = unidades(), y = $('lines').scrollTop;
    $('chd').innerHTML = 'Pedido · Caja ' + S.caja.numero;
    $('lines').innerHTML = it.map(function (x) { return '<div class="line fila"><div class="thumb ' + tinte(x.categoria) + '">' + dibujo(x.nombre, x.categoria) + '</div><div class="flex"><b>' + esc(x.nombre) + '</b><span>' + pesos(x.precio) + ' c/u · ' + pesos(x.precio * x.cant) + '</span></div><div class="step"><div data-a="menos" data-v="' + x.id + '">−</div><span>' + x.cant + '</span><div data-a="mas" data-v="' + x.id + '">+</div></div></div>'; }).join('') ||
      '<div class="empty"><svg viewBox="0 0 120 120" width="96" height="96"><circle cx="60" cy="60" r="44" fill="#5f6880" opacity=".08"/><path d="M38 44h46l-5 30H43z" fill="none" stroke="#a9afbd" stroke-width="4" stroke-linejoin="round"/><path d="M30 36h8l6 40h34" fill="none" stroke="#a9afbd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="86" r="4" fill="#a9afbd"/><circle cx="74" cy="86" r="4" fill="#a9afbd"/></svg>Tocá un producto para sumarlo al pedido.</div>';
    $('lines').scrollTop = y;
    $('grp').innerHTML = GR.map(function (g) { return '<div class="' + on(D.cfg.agrupar === g[0]) + '" data-a="agrupar" data-v="' + g[0] + '">' + g[1] + '</div>'; }).join('');
    $('c-unidad').className = D.cfg.unidad ? 'on' : '';
    var v = u ? ya('vales', { items: pedidoJs() }) : null; $('tcount').innerHTML = v ? nVales(v.vales.length) : '';
    $('cnt').innerHTML = u ? u + ' producto' + (u > 1 ? 's' : '') : 'Sin productos'; $('total').innerHTML = pesos(total());
    $('cobrar').className = 'cta' + (u ? '' : ' off'); ver('vaciar', !!u);
    ver('mbar', !!u); $('mcnt').innerHTML = $('cnt').innerHTML; $('mtot').innerHTML = pesos(total()); if (!u) abrirPedido(false);
  }

  function abrirPedido(si) { if (si) $('cart').classList.add('abierto'); else $('cart').classList.remove('abierto'); }   // sólo se nota en pantallas chicas

  // ---- cobro
  var IC = { E: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>', T: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>', M: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>' };
  function icono(k, c) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round">' + IC[k] + '</svg>'; }
  function partes() { var t = total(), tr = pago.m === 'T' ? t : pago.m === 'M' ? Math.min(pago.tr || 0, t) : 0; return { ef: t - tr, tr: tr }; }
  function abrirModal(html, ancho, fijo) { cerrable = !fijo; $('box').className = ancho ? 'wide' : ''; $('box').innerHTML = html; ver('modal', true); $('modal').scrollTop = 0; }
  function cerrarModal() { sinTeclado(); ver('modal', false); pago = null; venta = null; }
  function dinero(id, etiqueta, val, pista) { return '<div class="fld"><label>' + etiqueta + '</label><div class="money"><span>$</span><input id="' + id + '" type="tel" autocomplete="off" value="' + miles(val == null ? '' : val) + '" placeholder="' + (pista || '0') + '"></div></div>'; }
  function renglon(a, b, c) { return '<div class="fila"><span class="flex">' + a + '</span><span class="' + (c || '') + '">' + b + '</span></div>'; }
  function cobro() {
    abrirModal('<div class="fila"><div class="flex tit">Cobrar · Caja ' + S.caja.numero + '</div><div class="big">' + pesos(total()) + '</div></div><div class="par mets">' +
      [['E', 'Efectivo'], ['T', 'Transferencia'], ['M', 'Mixto']].map(function (m) { var s = pago.m === m[0]; return '<div class="met' + on(s) + '" data-a="medio" data-v="' + m[0] + '">' + icono(m[0], s ? '#d71920' : '#0e1424') + m[1] + '</div>'; }).join('') + '</div>' +
      '<div class="par imps">' + (pago.m === 'M' ? dinero('i-tr', 'Transferencia', pago.tr) + dinero('i-ef', 'Efectivo', pago.tr ? partes().ef : '') : '') + '<div id="rec"></div></div><div id="efe"></div><div id="cuenta"></div><div class="btns"><div class="sec" data-a="cerrarmodal">Volver</div><div class="cta" id="ok" data-a="confirmar">Confirmar venta</div></div>');
    efectivo(); cuenta();
  }
  function efectivo() {   // sólo se rearma cuando cambia la parte en efectivo, para no cerrar el teclado
    var p = partes(); if (p.ef <= 0) { $('efe').innerHTML = $('rec').innerHTML = ''; return; }
    var b = [p.ef]; [1000, 2000, 5000, 10000, 20000, 50000].forEach(function (v) { if (v > p.ef && b.length < 5) b.push(v); });
    $('rec').innerHTML = dinero('i-rec', 'Paga con', pago.rec, pesos(p.ef).slice(1)); $('efe').innerHTML = '<div class="quick">' + b.map(function (v) { return '<div data-a="billete" data-v="' + v + '">' + (v === p.ef ? 'Justo' : pesos(v)) + '</div>'; }).join('') + '</div>';
  }
  function puedeCobrar() { var p = partes(); return pago.m === 'T' || (!(pago.m === 'M' && (p.tr <= 0 || p.ef <= 0)) && (pago.rec == null || pago.rec >= p.ef)); }
  function cuenta() {
    var p = partes(), v = p.ef > 0 && pago.rec != null ? pago.rec - p.ef : null;
    $('cuenta').innerHTML = (p.tr > 0 ? '<div class="k" style="margin-top:12px">Mirá que la transferencia de ' + pesos(p.tr) + ' haya llegado antes de entregar.</div>' : '') + '<div class="calc">' + (pago.m === 'M' ? '' : p.ef > 0 ? renglon('Efectivo', pesos(p.ef)) : renglon('Transferencia', pesos(p.tr))) + (pago.m === 'M' && p.tr > 0 && p.ef > 0 && v == null ? renglon('En efectivo', pesos(p.ef)) : '') + (v != null ? renglon(v < 0 ? 'Falta' : 'Vuelto', pesos(Math.abs(v)), 'v' + (v < 0 ? ' bad' : '')) : '') + (pago.m === 'M' && !(p.tr > 0 && p.ef > 0) ? '<div class="k">Poné cuánto paga por transferencia; el resto va en efectivo.</div>' : '') + '</div>';
    $('ok').className = 'cta' + (puedeCobrar() ? '' : ' off');
  }
  function confirmar() {
    if (!pago || pago.hecho || !puedeCobrar()) return; var p = partes(), rec = p.ef > 0 ? (pago.rec == null ? p.ef : pago.rec) : 0; pago.hecho = true;
    var r = ya('vender', { items: pedidoJs(), total: total(), medio: pago.m, transferencia: p.tr, pagaCon: rec });
    if (!r) { datos(); cerrarModal(); vender(); return; }
    S.pedido = {}; S.q = ''; $('q').value = ''; S.cat = 'Todo'; sinTeclado(); pago = null; datos(); quien(); vender(); venta = r.venta; lista(rec - p.ef);
  }
  function lista(vuelto) {
    var v = venta, n = v.vales.length;
    abrirModal('<div class="par done"><div><div class="check"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#0b8a4a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></div><div class="k">Venta ' + v.codigo + ' lista</div><div class="big">' + pesos(v.total) + '</div><div class="calc">' + (v.efectivo ? renglon('Efectivo', pesos(v.efectivo)) : '') + (v.transferencia ? renglon('Transferencia', pesos(v.transferencia)) : '') + (vuelto > 0 ? renglon('Vuelto', pesos(vuelto), 'v') : '') + '</div><div class="imp" id="imp"></div><div class="btns"><div class="sec no" id="reint" data-a="reintentar">Reintentar</div><div class="cta" data-a="nueva">Nueva venta</div></div></div><div><div class="pw">' + papel(v) + '</div></div></div>', true, true);
    $('imp').innerHTML = n > 1 ? 'Imprimiendo ' + n + ' vales…' : 'Imprimiendo el vale…';
  }
  function impresion(d) {
    var aca = venta && venta.id === d.id && $('imp');
    if (d.ok) { if (aca) { $('imp').className = 'imp bien'; $('imp').innerHTML = 'Vales enviados a la ticketera.'; ver('reint', false); } if (S.vista === 'ventas' && S.caja) ventas(); return; }
    var m = d.error + (d.parcial ? ' Puede haber salido algún vale: revisá el papel antes de repetir.' : '') + ' La venta quedó guardada.';
    if (aca) { $('imp').className = 'imp mal'; $('imp').innerHTML = esc(m); ver('reint', true); }
    else aviso('No se imprimió ' + d.codigo + '. ' + m + ' Reintentá desde Ventas.');
  }

  // ---- vista previa del vale
  function dosX(s) { var r = [], l = ''; s.split(/\s+/).forEach(function (p) { while (p.length > 15) { if (l) { r.push(l); l = ''; } r.push(p.slice(0, 15)); p = p.slice(15); } if (!l) l = p; else if ((l + ' ' + p).length <= 15) l += ' ' + p; else { r.push(l); l = p; } }); if (l) r.push(l); return r.map(esc).join('\n'); }
  function papel(v) {
    var N = v.vales.length;
    return '<div class="paper">' + (D.cfg.escudo ? '<img src="img/vale.png">' : '') + v.vales.map(function (t, i) {
      var p = t.items[0].nombre.trim().toUpperCase();
      return '<div class="bx"><div class="fj fila"><span class="flex">GRANADEROS' + (i > 8 ? '' : ' ATLETIC CLUB') + '</span>' + (N > 1 ? (i + 1) + '/' + N : '') + '</div>' + (t.titulo ? '<div class="c n">' + esc(t.titulo) + '</div>' : '') +
        (t.unidad ? '<div class="' + (p.length <= 10 ? 'x3">' + esc(p) : 'x2">' + dosX(p)) + '</div>' : t.items.map(function (x) { return '<div class="dh"><span>' + esc((' ' + x.cant + ' x ' + x.nombre.trim().toUpperCase()).slice(0, 30)) + '</span></div>'; }).join('')) + '</div>' +
        '<div class="pie">' + esc('Vale ' + v.codigo + '-' + (i + 1) + ' · ' + v.cuando) + '</div>' + (i < N - 1 ? '<div class="cut">- - - - - - - - - - - - - - - - </div>' : '');
    }).join('') + '</div>';
  }

  // ---- ventas
  function medioTxt(v) { return v.medio === 'E' ? 'Efectivo' : v.medio === 'T' ? 'Transferencia' : 'Mixto'; }
  var VS = [];
  function ventas() {
    var r = ya('ventas'); if (!r) return; VS = r.ventas; var ef = r.efectivo, tr = r.transferencia, t = ef + tr, ag = {}, noms = [];
    VS.forEach(function (v) { if (v.anulada) return; v.items.forEach(function (i) { if (!ag[i.nombre]) { ag[i.nombre] = { q: 0, t: 0, c: i.categoria }; noms.push(i.nombre); } ag[i.nombre].q += i.cant; ag[i.nombre].t += i.cant * i.precio; }); });
    noms.sort(function (a, b) { return ag[b].t - ag[a].t; }); var mx = noms.length ? ag[noms[0]].t || 1 : 1;
    function kpi(k, v, x) { return '<div class="kpi' + (x ? ' main' : '') + '"><span class="k">' + k + '</span><strong>' + v + '</strong>' + (x || '') + '</div>'; }
    $('v-ventas').innerHTML = '<div class="par kpis">' + kpi('Total Caja ' + S.caja.numero, pesos(t), '<div class="split"><i style="width:' + (t ? ef / t * 100 : 0) + '%;background:#7fe0a8"></i><i style="width:' + (t ? tr / t * 100 : 0) + '%;background:#ff6b70"></i></div>') + kpi('Ventas en efectivo', pesos(ef)) + kpi('Transferencias', pesos(tr)) + kpi('Tickets', r.tickets) + '</div><div class="par cols"><div><div class="panel"><h3>Por producto</h3>' +
      (noms.map(function (n) { var v = ag[n]; return '<div class="prow fila"><div class="thumb ' + tinte(v.c) + '">' + dibujo(n, v.c) + '</div><div class="flex"><b>' + esc(n) + '</b> <span class="k">× ' + v.q + '</span><div class="bar" style="width:' + v.t / mx * 100 + '%"></div></div><em>' + pesos(v.t) + '</em></div>'; }).join('') || '<div class="empty">Todavía no hay ventas en la Caja ' + S.caja.numero + '.</div>') + '</div>' +
      '<div class="panel"><h3>Cajas del evento</h3>' + r.cajas.map(function (c) { return '<div class="prow fila"><div class="flex"><b>Caja ' + c.numero + '</b> · ' + esc(c.atiende) + '<br><span class="k">' + (!c.abierta ? 'Cerrada' : c.mia ? 'Abierta en ' + ACA : 'Abierta en otro dispositivo · sus ventas están en la planilla') + '</span></div>' + (c.mia ? '<em>' + pesos(c.total) + '</em>' : '') + '</div>'; }).join('') + '</div></div>' +
      '<div><div class="panel"><h3>Tickets</h3>' + (VS.map(function (v, i) { return '<div class="tk fila' + (v.anulada ? ' anul' : '') + '"><div class="flex"><b>' + v.codigo + '</b> · ' + pesos(v.total) + (v.anulada ? ' <span class="k">Anulada</span>' : v.impresa ? '' : ' <span class="k mal">Sin imprimir</span>') + '<br><span class="k">' + v.hora + ' · ' + medioTxt(v) + ' · ' + esc(v.items.map(function (x) { return x.cant + ' ' + x.nombre; }).join(', ')) + (v.enviada ? '' : ' · sin enviar') + '</span></div>' + (v.anulada ? '' : '<div class="mini" data-a="ticket" data-v="' + i + '">Vales</div><div class="mini" data-a="anular" data-v="' + i + '">Anular</div>') + '</div>'; }).join('') || '<div class="empty">Sin tickets.</div>') + '</div></div></div>';
  }

  // ---- cierre
  function cierre() {
    if (unidades()) { aviso('Hay un pedido sin cobrar. Cobralo o vacialo antes de cerrar.'); return; }
    var r = ya('ventas'); if (!r) return; var esp = S.caja.fondo + r.efectivo; S.esp = esp; S.cont = null;
    abrirModal('<div class="k">Cerrar Caja ' + S.caja.numero + ' · ' + esc(S.ev0.nombre) + '</div><div class="big" style="font-size:34px">Arqueo</div><div class="calc">' + renglon('Fondo de cambio', pesos(S.caja.fondo)) + renglon('Ventas en efectivo', pesos(r.efectivo)) + renglon('<b>Tiene que haber en la caja</b>', '<b>' + pesos(esp) + '</b>') + renglon('Transferencias a controlar', pesos(r.transferencia)) + '</div>' + dinero('i-arq', 'Efectivo contado', '', pesos(esp).slice(1)) + '<div class="calc" id="dif"></div><div class="btns"><div class="sec" data-a="salir">Salir sin cerrar</div><div class="cta off" id="okc" data-a="cerrarcaja">Cerrar caja</div></div><div class="k" style="margin-top:12px">Salir sin cerrar deja la caja abierta para retomarla desde ' + ACA + '. Una caja cerrada no se vuelve a abrir en este evento.</div>');
    difer();
  }
  function difer() { var v = S.cont; $('dif').innerHTML = v == null ? '<div class="k">Contá la plata y anotala para ver la diferencia.</div>' : renglon(v === S.esp ? 'Cierra justo' : v > S.esp ? 'Sobran' : 'Faltan', pesos(Math.abs(v - S.esp)), 'v' + (v < S.esp ? ' bad' : '')); $('okc').className = 'cta' + (v == null ? ' off' : ''); }
  function alInicio() { ver('modal', false); sinTeclado(); ya('dejar'); S.caja = null; S.ev0 = null; S.pedido = {}; S.vista = 'vender'; S.paso = 'evento'; S.sel = 0; datos(); pintar(); window.scrollTo(0, 0); refrescar(); }

  // ---- inicio
  function refrescar() {
    if (!D.conectado) { S.est = D.cfg.url ? '' : 'Falta conectar la planilla: Ajustes, Conexión.'; S.mal = true; if (!S.caja) pintar(); return; }
    S.est = 'Consultando la planilla…'; S.mal = false; if (!S.caja) estado();
    pedir('actualizar', {}, null, function (r) { datos(); S.mal = !!r.sin; S.est = r.sin ? 'Sin precio en la planilla, no se venden: ' + r.sin : 'Precios y cajas al día.'; repintarInicio(); }, function (e) { datos(); S.mal = true; S.est = e + ' Precios guardados: ' + D.catalogo + '.'; repintarInicio(); });
  }
  function repintarInicio() { if (S.caja || S.vista === 'ajustes') return; if (S.paso === 'nuevo' || (S.paso === 'caja' && S.sel)) estado(); else pintar(); }
  function estado() { var e = $('est'); if (e) { e.className = 'est flex' + (S.mal ? ' mal' : ''); e.innerHTML = esc(S.est); } }
  function fechaTxt() { return S.fecha.slice(8, 10) + '/' + S.fecha.slice(5, 7) + '/' + S.fecha.slice(0, 4); }
  function inicio() {
    var h = '<div class="fila shead"><img src="img/escudo.png"><div><h1>Granaderos Atletic Club</h1></div></div><div class="pasos"><div class="on"></div><div class="' + on(S.paso === 'caja') + '"></div></div>', e = S.ev && eventoDe(S.ev);
    if (S.paso === 'caja' && !e) S.paso = 'evento';
    if (D.cfg.url && !D.cfg.tieneClave) h += '<h2>Ingresá tu clave</h2><div class="k">Es la que te pasó el club. Queda guardada en ' + ACA + '.</div><div class="fld"><input class="in" id="i-cla" type="text" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div><div class="cta aire" data-a="entrarclave">Entrar</div>';
    else if (S.paso === 'evento') h += '<h2>Elegí el evento</h2>' + (D.eventos.map(function (e) { var n = e.cajas.filter(function (c) { return c.abierta; }).length; return '<div class="ev fila" data-a="evento" data-v="' + esc(e.id) + '"><div class="flex"><b>' + esc(e.nombre) + '</b><span class="chip">' + esc(e.comision) + '</span><small>' + esc(e.fecha) + ' · ' + n + ' caja' + (n === 1 ? '' : 's') + ' abierta' + (n === 1 ? '' : 's') + '</small></div><span class="go">Entrar</span></div>'; }).join('') || '<div class="k">No hay eventos en curso.</div>') + '<div class="new" data-a="nuevo">+ Iniciar evento nuevo</div>';
    else if (S.paso === 'nuevo') h += '<div class="back" data-a="atras">← Volver</div><h2>Evento nuevo</h2><div class="fld"><label>Nombre</label><input class="in" id="i-nom" type="text" value="' + esc(S.nombre) + '" placeholder="Ej: Buffet partido de Primera" autocomplete="off"></div><div class="fld"><label>Comisión que usa el buffet</label><div class="coms">' + (D.cfg.comision ? '<div class="op on">' + esc(D.cfg.comision) + '</div>' : [0, 2].map(function (k) { return '<div class="par">' + [k, k + 1].map(function (i) { return '<div class="op' + on(S.com === COMS[i]) + '" data-a="com" data-v="' + COMS[i] + '">' + COMS[i] + '</div>'; }).join('') + '</div>'; }).join('')) + '</div></div><div class="fld"><label>Fecha</label>' + (WEB ? '<input class="in" id="i-fec" type="date" value="' + S.fecha + '">' : '<div class="in" data-a="fecha">' + fechaTxt() + '</div>') + '</div><div class="cta aire" data-a="crear">Crear evento y elegir caja</div>';
    else {
      var c = S.sel ? cajaDe(e, S.sel) : null, abiertas = e.cajas.some(function (x) { return x.abierta; });
      h += '<div class="back" data-a="atras">← Cambiar de evento</div><h2>' + esc(e.nombre) + ' <span class="chip">' + esc(e.comision) + '</span></h2><div class="k" style="margin:-6px 0 12px">Elegí el número de caja de ' + ACA + '.</div><div class="cajas">' + [0, 3].map(function (f) { return '<div class="par">' + [1, 2, 3].map(function (k) { var n = f + k, x = cajaDe(e, n), off = x && (!x.abierta || !x.mia), t = !x ? 'Libre' : !x.abierta ? 'Cerrada' : x.mia ? 'Abierta acá · retomar' : 'En uso · ' + x.atiende; return '<div class="caja' + (off ? ' off' : '') + on(S.sel === n) + '"' + (off ? '' : ' data-a="caja" data-v="' + n + '"') + '><b>' + n + '</b><small>' + esc(t) + '</small></div>'; }).join('') + '</div>'; }).join('') + '</div>';
      if (S.sel) h += c && c.local ? '<div class="cta aire" data-a="retomar">Retomar Caja ' + S.sel + '</div>' : '<div class="par"><div class="fld"><label>Quién atiende</label><input class="in" id="i-at" type="text" value="' + esc(S.atiende) + '" placeholder="Nombre" autocomplete="off"></div>' + dinero('i-fo', 'Fondo de cambio', S.fondo) + '</div><div class="cta aire" data-a="abrir">Abrir Caja ' + S.sel + '</div>';
      else if (!abiertas) h += '<div class="back" style="margin-top:14px" data-a="finalizar">Cerrar este evento</div>';
    }
    $('sbox').innerHTML = h + '<div class="pie fila"><div class="est flex" id="est"></div>' + (D.pendientes ? '<div class="est mal">' + D.pendientes + ' sin enviar</div>' : '') + '<div class="b" data-a="refrescar">Actualizar</div><div class="b" data-a="ajustes">Ajustes</div></div>'; estado();
  }
  function entrar(n) { var r = ya('entrar', { evento: S.ev, caja: n }); if (!r) return; sinTeclado(); S.ev0 = r.evento; S.caja = r.caja; S.pedido = {}; S.vista = 'vender'; S.sel = 0; S.atiende = ''; S.fondo = ''; datos(); pintar(); window.scrollTo(0, 0); }

  // ---- ajustes
  function marca(k, t) { return '<div class="tog" data-a="cfg" data-v="' + k + '"><i class="' + (D.cfg[k] ? 'on' : '') + '"></i>' + t + '</div>'; }
  function cajero() { return D.cfg.rol === 'cajero'; }
  function ajustes() {
    var h = '<div class="fila"><div class="seg">' + [['prod', 'Productos'], ['vales', 'Vales y ticketera'], ['con', 'Conexión']].map(function (t) { return '<div class="' + on(S.tab === t[0]) + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</div>'; }).join('') + '</div></div>';
    if (S.tab === 'prod') h += '<div class="panel"><h3>Productos de la planilla</h3><div class="prow fila"><div class="flex k">Los precios y categorías se cambian en la administración. Última actualización: ' + esc(D.catalogo) + '.</div><div class="mini" data-a="catalogo">Actualizar</div></div>' + D.productos.map(function (p) { return '<div class="tk fila"><div class="thumb ' + tinte(p.categoria) + '">' + dibujo(p.nombre, p.categoria) + '</div><div class="flex"><b>' + esc(p.nombre) + '</b><br><span class="k">' + esc(p.categoria) + ' · ' + esc(p.retiro) + (p.unidad ? ' · siempre un vale por unidad' : '') + '</span></div><b>' + pesos(p.precio) + '</b></div>'; }).join('') + '</div>';
    else if (S.tab === 'vales') h += '<div class="par cols">' + (cajero() ? '' : '<div><div class="panel"><h3>Vales</h3><div class="seg grp">' + GR.map(function (g) { return '<div class="' + on(D.cfg.agrupar === g[0]) + '" data-a="agrupar" data-v="' + g[0] + '">' + g[1] + '</div>'; }).join('') + '</div>' + marca('unidad', 'Un vale por unidad') + marca('escudo', 'Escudo arriba de todo') + '</div></div>') + '<div><div class="panel"><h3>Ticketera</h3><div class="prow"><b>' + esc(D.cfg.macNombre) + '</b><br><span class="k">' + esc(D.cfg.mac) + '</span></div><div class="cta" data-a="prueba">Imprimir vale de prueba</div><div class="sec" data-a="ticketeras">Elegir otra</div></div>' + (WEB || cajero() ? '' : '<div class="panel"><h3>Tablet</h3>' + marca('arranque', 'Abrir la caja al prender la tablet') + '</div>') + '</div></div>';
    else h += '<div class="panel"><h3>Conexión con la planilla</h3><div class="fld"><label>Dirección del puente (termina en /exec)</label><input class="in" id="i-url" type="url" autocapitalize="off" autocorrect="off" value="' + esc(D.cfg.url) + '" placeholder="https://script.google.com/macros/s/…/exec"></div><div class="fld"><label>Clave</label><input class="in" id="i-cla" type="password" placeholder="' + (D.cfg.tieneClave ? 'Guardada; escribí para cambiarla' : 'Clave') + '"></div><div class="cta" data-a="conectar">Guardar y probar</div><div class="prow k">' + (D.cfg.quien ? 'Clave de: <b>' + esc(D.cfg.quien) + '</b> · ' + (cajero() ? 'cajero' : 'administrador') + (D.cfg.comision ? ' de ' + esc(D.cfg.comision) : '') + '<br>' : '') + (WEB ? 'Este dispositivo' : 'Esta tablet') + ': ' + esc(D.dispositivo) + '<br>Pendientes de enviar: ' + D.pendientes + (D.error ? '<br><span class="mal">Último problema: ' + esc(D.error) + '</span>' : '') + '</div></div>';
    $('v-ajustes').innerHTML = h;
  }

  // ---- toques
  var A = {
    vista: function (v) { sinTeclado(); S.vista = v; datos(); pintar(); window.scrollTo(0, 0); }, cat: function (v) { S.cat = v; pildoras(); grilla(); window.scrollTo(0, 0); },
    mas: function (v) { cambiar(v, 1); }, menos: function (v) { cambiar(v, -1); }, vaciar: function () { S.pedido = {}; grilla(); pedido(); },
    agrupar: function (v) { ya('cfg', { k: 'agrupar', v: v }); datos(); if (S.vista === 'ajustes') ajustes(); else pedido(); }, cfg: function (k) { ya('cfg', { k: k, v: !D.cfg[k] }); datos(); if (S.vista === 'ajustes') ajustes(); else pedido(); },
    verpedido: function () { abrirPedido(true); }, cerrarpedido: function () { abrirPedido(false); },
    cobrar: function () { if (!unidades()) return; abrirPedido(false); sinTeclado(); pago = { m: 'E', tr: 0, rec: null }; cobro(); }, medio: function (v) { sinTeclado(); pago.m = v; pago.tr = 0; pago.rec = null; cobro(); if (v === 'M') $('i-tr').focus(); },
    billete: function (v) { sinTeclado(); pago.rec = +v; $('i-rec').value = miles(v); cuenta(); }, confirmar: confirmar, cerrarmodal: cerrarModal, nueva: function () { cerrarModal(); window.scrollTo(0, 0); },
    reintentar: function () { ver('reint', false); $('imp').className = 'imp'; $('imp').innerHTML = 'Imprimiendo vales…'; ya('imprimir', { id: venta.id }); },
    ticket: function (i) { var v = VS[i]; abrirModal('<div class="k" style="margin-bottom:10px">Vales de la venta ' + v.codigo + '</div><div class="pw alto">' + papel(v) + '</div><div class="btns"><div class="sec" data-a="cerrarmodal">Volver</div><div class="cta" data-a="reimprimir" data-v="' + i + '">' + (v.impresa ? 'Reimprimir' : 'Imprimir') + '</div></div>' + (v.impresa ? '<div class="k" style="margin-top:12px">Salen marcados como REIMPRESIÓN.</div>' : '')); },
    reimprimir: function (i) { var v = VS[i]; cerrarModal(); if (ya('imprimir', { id: v.id })) aviso('Imprimiendo ' + v.codigo + '…'); },
    anular: function (i) { var v = VS[i]; abrirModal('<div class="k">Anular venta</div><div class="big" style="font-size:32px">' + v.codigo + ' · ' + pesos(v.total) + '</div><p style="margin-top:12px">Devolvé ' + (v.efectivo ? pesos(v.efectivo) + ' en efectivo' : '') + (v.efectivo && v.transferencia ? ' y ' : '') + (v.transferencia ? pesos(v.transferencia) + ' por transferencia' : '') + ' y pedí los vales impresos. No se puede deshacer.</p>' + (cajero() ? '<div class="fld"><label>Clave de un administrador</label><input class="in" id="i-adm" type="password" autocomplete="off" placeholder="No se guarda"></div>' : '') + '<div class="btns"><div class="sec" data-a="cerrarmodal">Volver</div><div class="cta" data-a="anularsi" data-v="' + v.id + '">Anular</div></div>'); },
    anularsi: function (id) {
      if (cajero()) { var k = $('i-adm').value.trim(); if (!k) { aviso('Falta la clave de un administrador'); $('i-adm').focus(); return; } sinTeclado(); pedir('anularCon', { id: id, clave: k }, 'Anulando la venta…', function () { cerrarModal(); aviso('Venta anulada'); datos(); quien(); ventas(); }, function (e) { aviso(e); datos(); quien(); }); return; }
      var r = ya('anular', { id: id }); cerrarModal(); if (r) aviso('Venta anulada'); datos(); quien(); ventas(); },
    cierre: cierre, salir: alInicio, cerrarcaja: function () { if (S.cont == null) return; var n = S.caja.numero; if (ya('cerrar', { contado: S.cont })) { alInicio(); aviso('Caja ' + n + ' cerrada'); } },
    evento: function (v) { S.ev = v; S.sel = 0; S.paso = 'caja'; pintar(); window.scrollTo(0, 0); refrescar(); }, nuevo: function () { S.paso = 'nuevo'; S.idNuevo = null; S.fecha = D.hoy; pintar(); window.scrollTo(0, 0); }, atras: function () { sinTeclado(); S.paso = 'evento'; S.sel = 0; pintar(); },
    com: function (v) { S.com = v; pintar(); }, fecha: function () { sinTeclado(); ya('fecha', { dia: S.fecha }); },
    crear: function () { S.nombre = S.nombre.trim(); if (!S.nombre) { aviso('Poné un nombre para el evento'); $('i-nom').focus(); return; } sinTeclado(); S.idNuevo = S.idNuevo || ya('id').id;   // el mismo id si se reintenta: no duplica
      pedir('crear', { id: S.idNuevo, nombre: S.nombre, comision: S.com, dia: S.fecha }, 'Creando el evento…', function () { datos(); S.ev = S.idNuevo; S.idNuevo = null; S.nombre = ''; S.sel = 0; S.paso = 'caja'; pintar(); window.scrollTo(0, 0); refrescar(); }); },
    caja: function (v) { S.sel = +v; var c = cajaDe(eventoDe(S.ev), S.sel); if (c && !S.atiende) S.atiende = c.atiende; pintar(); }, retomar: function () { entrar(S.sel); },
    abrir: function () { S.atiende = S.atiende.trim(); if (!S.atiende) { aviso('Poné quién atiende la caja'); $('i-at').focus(); return; } sinTeclado(); var n = S.sel; pedir('abrir', { evento: S.ev, caja: n, atiende: S.atiende, fondo: num(S.fondo) || 0 }, 'Abriendo la caja…', function () { datos(); entrar(n); }, function (e) { aviso(e); S.sel = 0; refrescar(); }); },
    finalizar: function () { var e = eventoDe(S.ev); abrirModal('<div class="k">Cerrar evento</div><div class="big" style="font-size:32px">' + esc(e.nombre) + '</div><p style="margin-top:12px">Se cierra para todas las cajas. Las ventas quedan en la planilla.</p><div class="btns"><div class="sec" data-a="cerrarmodal">Volver</div><div class="cta" data-a="finalizarsi">Cerrar evento</div></div>'); },
    finalizarsi: function () { cerrarModal(); pedir('cerrarEvento', { evento: S.ev }, 'Cerrando el evento…', function () { datos(); S.paso = 'evento'; pintar(); aviso('Evento cerrado'); }); },
    refrescar: refrescar, ajustes: function () { S.vista = 'ajustes'; datos(); pintar(); window.scrollTo(0, 0); }, salirajustes: function () { sinTeclado(); S.vista = 'vender'; datos(); pintar(); refrescar(); }, tab: function (v) { sinTeclado(); S.tab = v; datos(); ajustes(); window.scrollTo(0, 0); },
    catalogo: function () { pedir('actualizar', {}, 'Leyendo la planilla…', function (r) { datos(); ajustes(); aviso(r.sin ? 'Sin precio, no se venden: ' + r.sin : 'Productos actualizados'); }); },
    prueba: function () { if (ya('prueba')) aviso('Imprimiendo prueba…'); },
    ticketeras: function () { if (WEB) { ya('elegir'); return; } var r = ya('ticketeras'); if (!r) return; abrirModal('<div class="k">Ticketeras emparejadas</div>' + (r.lista.map(function (t) { return '<div class="ev fila" style="margin-top:10px" data-a="ticketera" data-v="' + esc(t.mac) + '" data-n="' + esc(t.nombre) + '"><div class="flex"><b>' + esc(t.nombre) + '</b><small>' + esc(t.mac) + '</small></div><span class="go">Usar</span></div>'; }).join('') || '<p>No hay ninguna. Emparejala en los ajustes de Bluetooth de Android.</p>') + '<div class="btns"><div class="sec" data-a="cerrarmodal">Volver</div></div>'); },
    ticketera: function (v, e) { ya('cfg', { k: 'mac', v: v }); ya('cfg', { k: 'macNombre', v: e.getAttribute('data-n') }); cerrarModal(); datos(); ajustes(); },
    entrarclave: function () { var c = $('i-cla').value.trim(); if (!c) { aviso('Escribí tu clave'); return; } sinTeclado(); ya('cfg', { k: 'clave', v: c }); pedir('actualizar', {}, 'Entrando…', function () { datos(); S.mal = false; S.est = 'Precios y cajas al día.'; pintar(); aviso(D.cfg.quien ? 'Hola, ' + D.cfg.quien : 'Listo'); }, function (e) { if (/clave/i.test(e)) ya('cfg', { k: 'clave', v: '' }); datos(); S.mal = true; S.est = e; pintar(); aviso(e); }); },
    conectar: function () { var u = $('i-url').value.trim(), c = $('i-cla').value.trim(); sinTeclado(); ya('cfg', { k: 'url', v: u }); if (c) ya('cfg', { k: 'clave', v: c }); pedir('actualizar', {}, 'Probando la conexión…', function () { datos(); ajustes(); aviso('Conexión correcta. ' + D.productos.length + ' productos.'); }, function (e) { datos(); ajustes(); aviso(e); }); }
  };
  function blanco(e) { while (e && e !== document) { if (e.getAttribute && e.getAttribute('data-a')) return e; e = e.parentNode; } return null; }
  document.addEventListener('click', function (ev) { var e = blanco(ev.target); if (e) { var a = e.getAttribute('data-a'); if (A[a]) A[a](e.getAttribute('data-v'), e); } else if (ev.target.id === 'medio' && cerrable) cerrarModal(); }, false);
  var toc = null; function soltar() { if (toc) toc.classList.remove('tocado'); toc = null; }
  document.addEventListener('touchstart', function (ev) { soltar(); toc = blanco(ev.target); if (toc) toc.classList.add('tocado'); }, false); document.addEventListener('touchend', soltar, false); document.addEventListener('touchcancel', soltar, false); document.addEventListener('touchmove', soltar, false);
  document.addEventListener('focus', function (ev) { var p = ev.target.parentNode; if (p && p.className === 'money') p.className = 'money foco'; }, true); document.addEventListener('blur', function (ev) { var p = ev.target.parentNode; if (p && p.className === 'money foco') p.className = 'money'; }, true);
  document.addEventListener('input', function (ev) {
    var t = ev.target, n; if (/^i-(fo|tr|ef|rec|arq)$/.test(t.id)) puntos(t);
    switch (t.id) {
      case 'q': S.q = t.value; grilla(); break; case 'i-nom': S.nombre = t.value; break; case 'i-fec': if (t.value) S.fecha = t.value; break; case 'i-at': S.atiende = t.value; break; case 'i-fo': S.fondo = t.value; break;
      case 'i-tr': n = Math.min(num(t.value) || 0, total()); pago.tr = n; pago.rec = null; $('i-ef').value = n ? miles(total() - n) : ''; efectivo(); cuenta(); break;
      case 'i-ef': n = Math.min(num(t.value) || 0, total()); pago.tr = total() - n; pago.rec = null; $('i-tr').value = miles(pago.tr); efectivo(); cuenta(); break;
      case 'i-rec': pago.rec = num(t.value); cuenta(); break; case 'i-arq': S.cont = num(t.value); difer(); break;
    }
  }, false);
  function aLaVista() { var e = document.activeElement; if (!e || e.tagName !== 'INPUT' || e.id === 'q') return; var r = e.getBoundingClientRect(), d = r.top - window.innerHeight * .4; if (r.top > 60 && r.bottom < window.innerHeight - 40) return; if ($('modal').classList.contains('no')) window.scrollBy(0, d); else $('modal').scrollTop += d; }
  window.addEventListener('resize', function () { setTimeout(aLaVista, 150); }, false); document.addEventListener('focus', function () { setTimeout(aLaVista, 350); }, true);
  document.addEventListener('keydown', function (ev) { if (ev.keyCode === 13) { if (ev.target.id === 'i-cla' && !$('start').classList.contains('no')) A.entrarclave(); else sinTeclado(); } }, false);

  function atras() {
    if (!$('espera').classList.contains('no')) return;
    if (!$('modal').classList.contains('no')) { cerrarModal(); return; }
    if (S.vista === 'ajustes' && !S.caja) A.salirajustes(); else if (S.caja && S.vista !== 'vender') A.vista('vender'); else if (S.caja) cierre(); else if (S.paso !== 'evento') A.atras(); else ya('minimizar');
  }
  setInterval(function () {
    var l = JSON.parse(String(T.novedades()));
    l.forEach(function (n) {
      if (n.t === 'resp') { var e = esperas[n.n]; delete esperas[n.n]; if (!e) return; if (e.tapa) ver('espera', false); if (n.ok) { if (e.fin) e.fin(n); } else if (e.mal) e.mal(n.error); else aviso(n.error); }
      else if (n.t === 'impresion') { if (S.caja) { datos(); quien(); } impresion(n); }
      else if (n.t === 'red') { D.pendientes = n.pendientes; D.error = n.error; if (S.caja) { quien(); if (S.vista === 'ventas') ventas(); } }
      else if (n.t === 'aviso') aviso(n.m);
      else if (n.t === 'cierre') abrirModal('<div class="k">Diferencia en el cierre</div><p style="margin-top:10px">' + esc(n.m) + '</p><div class="btns"><div class="cta" data-a="cerrarmodal">Entendido</div></div>');
      else if (n.t === 'fecha') { S.fecha = n.dia; if (S.paso === 'nuevo') pintar(); }
      else if (n.t === 'atras') atras(); else if (n.t === 'cfg') { datos(); if (S.vista === 'ajustes') ajustes(); }
    });
  }, 250);
  window.Caja = { S: S, D: function () { return D; } };
  datos(); pintar(); refrescar();
})();
