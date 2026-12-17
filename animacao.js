// animacao.js: desenha cada fluxo como diagrama limpo (SVG) e acende as etapas em ordem.
// render(fluxo, tMs) é função pura do tempo: o relógio da página e o gravador só escolhem o t.
(function () {
  'use strict';
  var FLUXOS = window.FLUXOS || [];
  var NS = 'http://www.w3.org/2000/svg';

  // ---------- curvas ----------
  function bez(x1, y1, x2, y2) {
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x, i;
      for (i = 0; i < 28; i++) {
        t = (lo + hi) / 2;
        var cx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
        if (cx < x) lo = t; else hi = t;
      }
      return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    };
  }
  var ENTRADA = bez(0.05, 0.7, 0.1, 1);
  var PACOTE = bez(0.2, 0, 0, 1);
  var SAIDA = bez(0.3, 0, 0.8, 0.15);
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // ---------- cores (rgba como vetor) ----------
  var C = {
    card: [26, 29, 41, 1], borda: [247, 248, 252, 0.14], azul: [0, 31, 254, 1], claro: [140, 155, 255, 1],
    tique: [134, 219, 170, 1], ink: [247, 248, 252, 1], mut: [154, 160, 184, 1], branco: [255, 255, 255, 1],
    branco80: [255, 255, 255, 0.8], marcaIdle: [247, 248, 252, 0.5]
  };
  function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; }
  function css(c) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3].toFixed(3) + ')'; }

  // ---------- tempo do fluxo ----------
  function tempos(fluxo) {
    var prof = {}, g = null, i;
    for (i = 0; i < fluxo.etapas.length; i++) if (fluxo.etapas[i].tipo === 'gatilho') { g = fluxo.etapas[i].id; break; }
    if (!g) g = fluxo.etapas[0].id;
    prof[g] = 0;
    var fila = [g];
    while (fila.length) {
      var a = fila.shift();
      for (i = 0; i < fluxo.ligacoes.length; i++) {
        var l = fluxo.ligacoes[i];
        if (l[2] === 'volta' || l[0] !== a || prof[l[1]] !== undefined) continue;
        prof[l[1]] = prof[a] + 1;
        fila.push(l[1]);
      }
    }
    var dmax = 0, id;
    for (id in prof) if (prof[id] > dmax) dmax = prof[id];
    var t0 = {};
    for (i = 0; i < fluxo.etapas.length; i++) t0[fluxo.etapas[i].id] = 600 + (prof[fluxo.etapas[i].id] || 0) * 1000;
    var ultimo = 600 + dmax * 1000;
    var assentado = ultimo + 1050;            // 300 subir + 450 segurar + 300 assentar
    var aceso = Math.max(1800, 10000 - (assentado + 500 + 300)); // ciclo mínimo de 10 s para o vídeo
    var fade = assentado + aceso;
    return { t0: t0, assentado: assentado, fade: fade, duracao: fade + 500 + 300, ultimo: ultimo };
  }

  // ---------- medição de texto ----------
  var ctx = document.createElement('canvas').getContext('2d');
  function larg(txt, peso, tam) { ctx.font = peso + ' ' + tam + 'px Inter, system-ui, sans-serif'; return ctx.measureText(txt).width; }
  function quebrar(txt, peso, tam, max) {
    if (!txt) return [];
    var pal = txt.split(/\s+/), linhas = [], atual = '', i;
    for (i = 0; i < pal.length; i++) {
      var tent = atual ? atual + ' ' + pal[i] : pal[i];
      if (atual && larg(tent, peso, tam) > max) { linhas.push(atual); atual = pal[i]; } else atual = tent;
    }
    if (atual) linhas.push(atual);
    return linhas;
  }

  // ---------- geometria ----------
  var R = 12; // raio das dobras
  function arredondar(pts, r) {
    // pts: [[x,y],...]; devolve {d, poli}
    var d = 'M' + pts[0][0] + ' ' + pts[0][1], poli = [pts[0].slice()], i, k;
    for (i = 1; i < pts.length - 1; i++) {
      var p = pts[i], a = pts[i - 1], b = pts[i + 1];
      var d1 = Math.hypot(p[0] - a[0], p[1] - a[1]), d2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
      var rr = Math.min(r, d1 / 2, d2 / 2);
      var A = [p[0] - (p[0] - a[0]) / d1 * rr, p[1] - (p[1] - a[1]) / d1 * rr];
      var B = [p[0] + (b[0] - p[0]) / d2 * rr, p[1] + (b[1] - p[1]) / d2 * rr];
      d += ' L' + A[0].toFixed(2) + ' ' + A[1].toFixed(2) + ' Q' + p[0] + ' ' + p[1] + ' ' + B[0].toFixed(2) + ' ' + B[1].toFixed(2);
      poli.push(A);
      for (k = 1; k <= 8; k++) {
        var u = k / 8;
        poli.push([(1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * p[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * p[1] + u * u * B[1]]);
      }
    }
    var f = pts[pts.length - 1];
    d += ' L' + f[0] + ' ' + f[1];
    poli.push(f.slice());
    return { d: d, poli: poli };
  }
  function comprimentos(poli) {
    var cum = [0], i;
    for (i = 1; i < poli.length; i++) cum.push(cum[i - 1] + Math.hypot(poli[i][0] - poli[i - 1][0], poli[i][1] - poli[i - 1][1]));
    return cum;
  }
  function pontoEm(poli, cum, frac) {
    var alvo = cum[cum.length - 1] * frac, i = 1;
    while (i < cum.length - 1 && cum[i] < alvo) i++;
    var seg = cum[i] - cum[i - 1] || 1, u = (alvo - cum[i - 1]) / seg;
    return [poli[i - 1][0] + (poli[i][0] - poli[i - 1][0]) * u, poli[i - 1][1] + (poli[i][1] - poli[i - 1][1]) * u];
  }

  function el(nome, attrs, pai) {
    var e = document.createElementNS(NS, nome), k;
    for (k in attrs) e.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }

  function formaBloco(tipo, W, H) {
    var r = 14, g = 28, tl = r, bl = r, tr = r, br = r;
    if (tipo === 'gatilho') { tl = g; bl = g; }
    if (tipo === 'saida') { tr = g; br = g; }
    return 'M' + tl + ' 0H' + (W - tr) + 'A' + tr + ' ' + tr + ' 0 0 1 ' + W + ' ' + tr + 'V' + (H - br) + 'A' + br + ' ' + br + ' 0 0 1 ' + (W - br) + ' ' + H +
      'H' + bl + 'A' + bl + ' ' + bl + ' 0 0 1 0 ' + (H - bl) + 'V' + tl + 'A' + tl + ' ' + tl + ' 0 0 1 ' + tl + ' 0Z';
  }
  function formaMarca(tipo, x, y, tam) {
    var s = tam || 14;
    if (tipo === 'ia') return 'M' + (x + 4) + ' ' + y + 'H' + (x + s) + 'V' + (y + s) + 'H' + x + 'V' + (y + 4) + 'Z';
    if (tipo === 'decisao') return 'M' + (x + s / 2) + ' ' + (y - 1) + 'L' + (x + s + 1) + ' ' + (y + s / 2) + 'L' + (x + s / 2) + ' ' + (y + s + 1) + 'L' + (x - 1) + ' ' + (y + s / 2) + 'Z';
    return 'M' + (x + 3) + ' ' + y + 'H' + (x + s - 3) + 'Q' + (x + s) + ' ' + y + ' ' + (x + s) + ' ' + (y + 3) + 'V' + (y + s - 3) + 'Q' + (x + s) + ' ' + (y + s) + ' ' + (x + s - 3) + ' ' + (y + s) + 'H' + (x + 3) + 'Q' + x + ' ' + (y + s) + ' ' + x + ' ' + (y + s - 3) + 'V' + (y + 3) + 'Q' + x + ' ' + y + ' ' + (x + 3) + ' ' + y + 'Z';
  }

  // ---------- construção do SVG ----------
  function construir(fluxo, orient) {
    var vert = orient === 'v';
    var cfg = vert ? { fn: 19, fs: 14.5, pad: 14, passo: 0 } : { fn: 17, fs: 13, pad: 16, passo: 200, W: 168 };
    var cols = fluxo.etapas.map(function (e) { return e.col; }), lins = fluxo.etapas.map(function (e) { return e.lin; });
    var minC = Math.min.apply(0, cols), maxC = Math.max.apply(0, cols), minL = Math.min.apply(0, lins), maxL = Math.max.apply(0, lins);
    var nLanes = maxL - minL + 1, M = vert ? 10 : 14, VB_V = 450, GAP_V = 14;
    var W = cfg.W;
    if (vert) W = Math.min(224, Math.floor((VB_V - 2 * M - (nLanes - 1) * GAP_V) / nLanes));
    var larguraTexto = W - 2 * cfg.pad;
    var temVolta = fluxo.ligacoes.some(function (l) { return l[2] === 'volta'; });

    // texto e altura uniforme
    var infos = {}, H = 0;
    fluxo.etapas.forEach(function (e) {
      var n = quebrar(e.nome, 600, cfg.fn, larguraTexto), s = quebrar(e.sub, 400, cfg.fs, larguraTexto);
      infos[e.id] = { n: n, s: s };
      var h = 31 + n.length * cfg.fn * 1.2 + (s.length ? 3 + s.length * cfg.fs * 1.3 : 0) + 13;
      if (h > H) H = h;
    });
    H = Math.max(76, Math.ceil(H));
    var passoLin = Math.max(110, H + 24), passoCol = vert ? H + 36 : cfg.passo;

    var pos = {};
    fluxo.etapas.forEach(function (e) {
      if (vert) {
        pos[e.id] = { x: nLanes === 1 ? (VB_V - W) / 2 : M + (e.lin - minL) * (W + GAP_V), y: M + (e.col - minC) * passoCol };
      } else {
        pos[e.id] = { x: M + (e.col - minC) * passoCol, y: M + (e.lin - minL) * passoLin };
      }
    });
    var vbW, vbH;
    if (vert) { vbW = VB_V; vbH = 2 * M + (maxC - minC) * passoCol + H; }
    else { vbW = 2 * M + (maxC - minC) * passoCol + W; vbH = 2 * M + (maxL - minL) * passoLin + H + (temVolta ? 34 : 0); }
    if (vert && temVolta) vbW = VB_V; // a volta corre pelo vazio ao lado do bloco

    var svg = el('svg', { viewBox: '0 0 ' + vbW + ' ' + vbH, class: 'dg ' + orient, role: 'img', 'aria-label': 'Diagrama: ' + fluxo.titulo, focusable: 'false' });
    var gArestas = el('g', {}, svg), gBlocos = el('g', {}, svg), gPacotes = el('g', {}, svg);
    var depth = tempos(fluxo);

    // arestas
    var arestas = fluxo.ligacoes.map(function (l) {
      var a = pos[l[0]], b = pos[l[1]], pts;
      if (l[2] === 'volta') {
        if (vert) {
          var xr = Math.min(vbW - 4, Math.max(a.x, b.x) + W + 22);
          pts = [[a.x + W, a.y + H / 2], [xr, a.y + H / 2], [xr, b.y + H / 2], [b.x + W, b.y + H / 2]];
        } else {
          var yb = Math.max(a.y, b.y) + H + 28;
          pts = [[a.x + W / 2, a.y + H], [a.x + W / 2, yb], [b.x + W / 2, yb], [b.x + W / 2, b.y + H]];
        }
      } else if (vert) {
        var x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y, ym = (y1 + y2) / 2;
        pts = x1 === x2 ? [[x1, y1], [x2, y2]] : [[x1, y1], [x1, ym], [x2, ym], [x2, y2]];
      } else {
        var xa = a.x + W, ya = a.y + H / 2, xb = b.x, yb2 = b.y + H / 2, xm = (xa + xb) / 2;
        pts = ya === yb2 ? [[xa, ya], [xb, yb2]] : [[xa, ya], [xm, ya], [xm, yb2], [xb, yb2]];
      }
      var g = arredondar(pts, R), cum = comprimentos(g.poli), volta = l[2] === 'volta';
      var base = el('path', { d: g.d, class: 'aresta' + (volta ? ' volta' : '') }, gArestas);
      var acesa = el('path', { d: g.d, class: 'aresta-acesa' + (volta ? ' volta' : ''), opacity: 0 }, gArestas);
      if (!volta) { acesa.setAttribute('pathLength', 1); acesa.setAttribute('stroke-dasharray', '0 2'); }
      var pac = null;
      if (!volta) pac = el('rect', { width: 12, height: 12, rx: 3, x: -6, y: -6, class: 'pacote', opacity: 0 }, gPacotes);
      var ts = depth.t0[l[0]] + 500, te = Math.max(depth.t0[l[1]], ts + 200);
      return { volta: volta, acesa: acesa, pac: pac, poli: g.poli, cum: cum, ts: ts, te: te };
    });

    // blocos
    var blocos = fluxo.etapas.map(function (e) {
      var p = pos[e.id], inf = infos[e.id];
      var g = el('g', { transform: 'translate(' + p.x + ' ' + p.y + ')', class: 'bloco' }, gBlocos);
      var placa = el('path', { d: formaBloco(e.tipo, W, H), class: 'placa' }, g);
      var marca = el('path', { d: formaMarca(e.tipo, cfg.pad, 12), class: 'marca' }, g);
      var tique = el('path', { d: 'M' + (W - 27) + ' 19L' + (W - 23) + ' 23L' + (W - 15) + ' 14', class: 'tique', opacity: 0 }, g);
      var nome = el('text', { x: cfg.pad, y: 0, class: 'nome-bloco', 'font-size': cfg.fn, 'font-weight': 600 }, g);
      inf.n.forEach(function (ln, i) {
        var ts = el('tspan', { x: cfg.pad, y: (31 + cfg.fn * 0.85 + i * cfg.fn * 1.2).toFixed(1) }, nome);
        ts.textContent = ln;
      });
      var sub = null;
      if (inf.s.length) {
        sub = el('text', { x: cfg.pad, y: 0, class: 'sub-bloco', 'font-size': cfg.fs, 'font-weight': 400 }, g);
        var topo = 31 + inf.n.length * cfg.fn * 1.2 + 3;
        inf.s.forEach(function (ln, i) {
          var ts = el('tspan', { x: cfg.pad, y: (topo + cfg.fs * 0.85 + i * cfg.fs * 1.3).toFixed(1) }, sub);
          ts.textContent = ln;
        });
      }
      return { id: e.id, placa: placa, marca: marca, tique: tique, nome: nome, sub: sub };
    });

    var res = { svg: svg, blocos: blocos, arestas: arestas, tempo: depth };
    renderDiag(res, 0); // estado inicial pelos mesmos atributos do render
    return res;
  }


  // ---------- miniatura do cartão: mesma grade e ligações, blocos sem texto ----------
  function construirMini(fluxo) {
    var BW = 40, BH = 26, PC = BW + 18, PL = BH + 12, M = 4;
    var cols = fluxo.etapas.map(function (e) { return e.col; }), lins = fluxo.etapas.map(function (e) { return e.lin; });
    var minC = Math.min.apply(0, cols), maxC = Math.max.apply(0, cols), minL = Math.min.apply(0, lins), maxL = Math.max.apply(0, lins);
    var temVolta = fluxo.ligacoes.some(function (l) { return l[2] === 'volta'; });
    var vbW = 2 * M + (maxC - minC) * PC + BW, vbH = 2 * M + (maxL - minL) * PL + BH + (temVolta ? 12 : 0);
    var svg = el('svg', { viewBox: '0 0 ' + vbW + ' ' + vbH, class: 'dg mini', 'aria-hidden': 'true', focusable: 'false' });
    var gA = el('g', {}, svg), gB = el('g', {}, svg), gP = el('g', {}, svg);
    var depth = tempos(fluxo), pos = {};
    fluxo.etapas.forEach(function (e) { pos[e.id] = { x: M + (e.col - minC) * PC, y: M + (e.lin - minL) * PL }; });
    var arestas = fluxo.ligacoes.map(function (l) {
      var a = pos[l[0]], b = pos[l[1]], pts, volta = l[2] === 'volta';
      if (volta) {
        var yb = Math.max(a.y, b.y) + BH + 8;
        pts = [[a.x + BW / 2, a.y + BH], [a.x + BW / 2, yb], [b.x + BW / 2, yb], [b.x + BW / 2, b.y + BH]];
      } else {
        var xa = a.x + BW, ya = a.y + BH / 2, xb = b.x, yb2 = b.y + BH / 2, xm = (xa + xb) / 2;
        pts = ya === yb2 ? [[xa, ya], [xb, yb2]] : [[xa, ya], [xm, ya], [xm, yb2], [xb, yb2]];
      }
      var g = arredondar(pts, 6), cum = comprimentos(g.poli);
      el('path', { d: g.d, class: 'aresta' + (volta ? ' volta' : '') }, gA);
      var acesa = el('path', { d: g.d, class: 'aresta-acesa' + (volta ? ' volta' : ''), opacity: 0 }, gA);
      var pac = null;
      if (!volta) { acesa.setAttribute('pathLength', 1); acesa.setAttribute('stroke-dasharray', '0 2'); pac = el('rect', { width: 8, height: 8, rx: 2, x: -4, y: -4, class: 'pacote', opacity: 0 }, gP); }
      var ts = depth.t0[l[0]] + 500, te = Math.max(depth.t0[l[1]], ts + 200);
      return { volta: volta, acesa: acesa, pac: pac, poli: g.poli, cum: cum, ts: ts, te: te };
    });
    var blocos = fluxo.etapas.map(function (e) {
      var p = pos[e.id];
      var g = el('g', { transform: 'translate(' + p.x + ' ' + p.y + ')', class: 'bloco' }, gB);
      var placa = el('rect', { width: BW, height: BH, rx: 7, class: 'placa' }, g);
      var marca = el('path', { d: formaMarca(e.tipo, 6, 6, 8), class: 'marca' }, g);
      return { id: e.id, placa: placa, marca: marca, nome: null, sub: null, tique: null };
    });
    var res = { svg: svg, blocos: blocos, arestas: arestas, tempo: depth };
    renderDiag(res, depth.assentado + 200);
    return res;
  }

  // ---------- render: função pura de t ----------
  function estadoBloco(dt) {
    var s;
    if (dt < 0) s = { fill: C.card, stroke: C.borda, sw: 2, nome: C.ink, sub: C.mut, marca: C.marcaIdle, tique: 0 };
    else if (dt < 300) {
      var u = ENTRADA(dt / 300);
      s = { fill: mix(C.card, C.azul, u), stroke: mix(C.borda, C.azul, u), sw: 2, nome: mix(C.ink, C.branco, u), sub: mix(C.mut, C.branco80, u), marca: mix(C.marcaIdle, C.branco, u), tique: 0 };
    } else if (dt < 750) s = { fill: C.azul, stroke: C.azul, sw: 2, nome: C.branco, sub: C.branco80, marca: C.branco, tique: 0 };
    else {
      var v = PACOTE(lim((dt - 750) / 300));
      s = { fill: mix(C.azul, C.card, v), stroke: mix(C.azul, C.claro, v), sw: 2 + 0.5 * v, nome: mix(C.branco, C.ink, v), sub: mix(C.branco80, C.mut, v), marca: mix(C.branco, C.claro, v), tique: v };
    }
    return s;
  }
  function renderDiag(d, t) {
    var tp = d.tempo, f = t > tp.fade ? SAIDA(lim((t - tp.fade) / 500)) : 0, i;
    for (i = 0; i < d.blocos.length; i++) {
      var b = d.blocos[i], s = estadoBloco(f > 0 ? 9999 : t - tp.t0[b.id]);
      if (f > 0) {
        s = { fill: mix(s.fill, C.card, f), stroke: mix(s.stroke, C.borda, f), sw: 2.5 - 0.5 * f, nome: s.nome, sub: mix(s.sub, C.mut, f), marca: mix(s.marca, C.marcaIdle, f), tique: s.tique * (1 - f) };
      }
      b.placa.setAttribute('fill', css(s.fill));
      b.placa.setAttribute('stroke', css(s.stroke));
      b.placa.setAttribute('stroke-width', s.sw.toFixed(2));
      b.marca.setAttribute('fill', css(s.marca));
      if (b.nome) b.nome.setAttribute('fill', css(s.nome));
      if (b.sub) b.sub.setAttribute('fill', css(s.sub));
      if (b.tique) b.tique.setAttribute('opacity', s.tique.toFixed(3));
    }
    for (i = 0; i < d.arestas.length; i++) {
      var a = d.arestas[i];
      if (a.volta) {
        var u = lim((t - (tp.assentado - 300)) / 400) * (1 - f);
        a.acesa.setAttribute('opacity', u.toFixed(3));
        continue;
      }
      var raw = (t - a.ts) / (a.te - a.ts), p = raw <= 0 ? 0 : raw >= 1 ? 1 : PACOTE(raw);
      a.acesa.setAttribute('opacity', p > 0 ? (1 - f).toFixed(3) : 0);
      a.acesa.setAttribute('stroke-dasharray', p.toFixed(4) + ' 2');
      if (raw > 0 && raw < 1 && f === 0) {
        var pt = pontoEm(a.poli, a.cum, p);
        a.pac.setAttribute('transform', 'translate(' + pt[0].toFixed(2) + ' ' + pt[1].toFixed(2) + ')');
        a.pac.setAttribute('opacity', 1);
      } else a.pac.setAttribute('opacity', 0);
    }
  }

  // ---------- registro (vídeo) ----------
  var registro = {};
  function porSlug(slug) { for (var i = 0; i < FLUXOS.length; i++) if (FLUXOS[i].slug === slug) return FLUXOS[i]; return null; }
  function render(fluxo, t) {
    var r = registro[fluxo.slug];
    if (!r) return;
    if (r.titulo && window.Efeitos) window.Efeitos.tituloEm(r.titulo, t);
    ['h', 'v'].forEach(function (o) {
      var d = r[o];
      if (!d) return;
      var box = d.svg.getBoundingClientRect();
      if (box.width === 0 && !r.forcar) return;
      renderDiag(d, t);
    });
  }
  window.__portfolio = null;

  function pilula(txt, cls) { var s = document.createElement('span'); s.className = 'pilula ' + cls; s.textContent = txt; return s; }
  function pilulaNos(n, ancora) {
    var s = pilula('', 'p-num'), num = document.createElement('span'), leitor = document.createElement('span'), resto = document.createElement('span');
    num.className = 'num'; num.setAttribute('aria-hidden', 'true'); num.textContent = String(n);
    num.style.minWidth = String(n).length + 'ch';
    resto.setAttribute('aria-hidden', 'true'); resto.textContent = ' nós no original';
    leitor.className = 'so-leitor'; leitor.textContent = n + ' nós no original';
    s.appendChild(num); s.appendChild(resto); s.appendChild(leitor);
    if (window.Efeitos) window.Efeitos.contar(num, n, ancora || s);
    return s;
  }
  function classeSelo(f) { return f.rotulo === 'Protótipo' ? 'p-proto' : 'p-prod'; }
  function mq(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  var SETA = '<svg class="seta" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><use href="#seta"/></svg>';

  function montarPagina() {
    var grade = document.getElementById('fluxos');
    var dlg = document.getElementById('modal');
    if (!grade || !dlg) return;
    var reduzido = mq('(prefers-reduced-motion: reduce)');
    var fino = mq('(hover: hover) and (pointer: fine)');
    grade.textContent = '';

    // ----- cartões com miniatura -----
    var minis = {};
    FLUXOS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cartao spot'; b.setAttribute('data-slug', f.slug);
      var th = document.createElement('span'); th.className = 'c-mini'; th.setAttribute('aria-hidden', 'true');
      var m = construirMini(f); th.appendChild(m.svg);
      var tit = document.createElement('span'); tit.className = 'c-tit'; tit.id = 'ct-' + f.slug; tit.textContent = f.titulo;
      var tx = document.createElement('span'); tx.className = 'c-txt'; tx.id = 'cd-' + f.slug; tx.textContent = f.texto;
      b.setAttribute('aria-labelledby', tit.id); b.setAttribute('aria-describedby', tx.id);
      var base = document.createElement('span'); base.className = 'c-base';
      var selos = document.createElement('span'); selos.className = 'c-selos';
      selos.appendChild(pilula(f.rotulo, classeSelo(f)));
      selos.appendChild(pilula(f.nosReais + ' nós', 'p-num'));
      var ver = document.createElement('span'); ver.className = 'c-ver'; ver.innerHTML = 'Ver o fluxo ' + SETA;
      base.appendChild(selos); base.appendChild(ver);
      b.appendChild(th); b.appendChild(tit); b.appendChild(tx); b.appendChild(base);
      grade.appendChild(b);
      minis[f.slug] = { m: m, btn: b, ini: 0 };
      b.addEventListener('click', function () { abrirFluxo(f.slug, b, true); });
    });

    // hover/foco: a miniatura roda o ciclo; ao sair volta ao aceso e parado
    var ativas = {}, rodando = false;
    function repouso(k) { renderDiag(minis[k].m, minis[k].m.tempo.assentado + 200); }
    function quadro(agora) {
      var ks = Object.keys(ativas);
      if (!ks.length) { rodando = false; return; }
      ks.forEach(function (k) { renderDiag(minis[k].m, (agora - ativas[k]) % minis[k].m.tempo.duracao); });
      requestAnimationFrame(quadro);
    }
    if (fino && !reduzido) {
      Object.keys(minis).forEach(function (k) {
        var b = minis[k].btn;
        function liga() { if (ativas[k] === undefined) { ativas[k] = performance.now(); if (!rodando) { rodando = true; requestAnimationFrame(quadro); } } }
        function desliga() { if (ativas[k] !== undefined) { delete ativas[k]; repouso(k); } }
        b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') liga(); });
        b.addEventListener('pointerleave', desliga);
        b.addEventListener('focus', function () { if (b.matches(':focus-visible')) liga(); });
        b.addEventListener('blur', desliga);
      });
    }

    // ----- modal único -----
    var corpo = dlg.querySelector('.m-corpo');
    var h2 = dlg.querySelector('.m-titulo');
    var bFechar = dlg.querySelector('.m-fechar');
    var modoAtual = null, slugAtual = null, origem = null, empilhou = false, raf = 0, rel = null, fechando = false;
    h2.setAttribute('tabindex', '-1');

    function parar() { if (raf) cancelAnimationFrame(raf); raf = 0; rel = null; }
    function limpar() { parar(); corpo.textContent = ''; }

    function preencherFluxo(slug) {
      var f = porSlug(slug); if (!f) return false;
      modoAtual = 'fluxo'; slugAtual = slug; dlg.setAttribute('data-modo', 'fluxo');
      limpar();
      dlg.setAttribute('aria-labelledby', 'm-t'); dlg.removeAttribute('aria-label');
      if (window.Efeitos) window.Efeitos.refazer(h2, f.titulo); else h2.textContent = f.titulo;
      var dia = document.createElement('div'); dia.className = 'diagrama';
      var h = construir(f, 'h'), v = construir(f, 'v');
      dia.appendChild(h.svg); dia.appendChild(v.svg);
      var tx = document.createElement('div'); tx.className = 'texto';
      var p = document.createElement('p'); p.className = 'descricao'; p.textContent = f.texto;
      var meta = document.createElement('div'); meta.className = 'meta';
      meta.appendChild(pilula(f.rotulo, classeSelo(f)));
      meta.appendChild(pilulaNos(f.nosReais, meta));
      tx.appendChild(p); tx.appendChild(meta);
      if (f.codigo) {
        var pc = document.createElement('p'); pc.className = 'codigo';
        pc.appendChild(document.createTextNode(f.codigo.antes));
        var a = document.createElement('a'); a.href = f.codigo.url; a.textContent = f.codigo.nome;
        pc.appendChild(a); pc.appendChild(document.createTextNode('.')); tx.appendChild(pc);
      }
      var nav = document.createElement('div'); nav.className = 'm-nav';
      nav.innerHTML = '<button type="button" class="botao" data-ir="-1">' + SETA.replace('class="seta"', 'class="seta volta-seta"') + ' Anterior</button><button type="button" class="botao" data-ir="1">Próximo ' + SETA + '</button>';
      corpo.appendChild(dia); corpo.appendChild(tx); corpo.appendChild(nav);
      nav.addEventListener('click', function (e) {
        var bt = e.target.closest('[data-ir]'); if (!bt) return;
        var i = FLUXOS.indexOf(porSlug(slugAtual)), n = FLUXOS.length;
        var alvo = FLUXOS[(i + Number(bt.getAttribute('data-ir')) + n) % n].slug;
        abrirFluxo(alvo, origem, false, true);
      });
      var d = { h: h, v: v }, dur = h.tempo.duracao;
      function pintar(t) { ['h', 'v'].forEach(function (o) { if (d[o].svg.getBoundingClientRect().width > 0) renderDiag(d[o], t); }); }
      if (reduzido) {
        pintar(h.tempo.assentado + 200);
        window.addEventListener('resize', function r() { if (!dlg.open || slugAtual !== slug) { window.removeEventListener('resize', r); return; } pintar(h.tempo.assentado + 200); });
      } else {
        pintar(0);
        function ciclo(agora) {
          if (!dlg.open || slugAtual !== slug || document.hidden) { if (dlg.open && slugAtual === slug) raf = requestAnimationFrame(ciclo); return; }
          if (rel === null) rel = agora;
          pintar((agora - rel) % dur);
          raf = requestAnimationFrame(ciclo);
        }
        raf = requestAnimationFrame(ciclo);
      }
      return true;
    }

    function preencherTela(nome, img) {
      modoAtual = 'tela'; slugAtual = nome; dlg.setAttribute('data-modo', 'tela');
      limpar();
      dlg.removeAttribute('aria-labelledby'); dlg.setAttribute('aria-label', img.alt);
      h2.textContent = '';
      var fig = document.createElement('figure'); fig.className = 'm-fig';
      var im = document.createElement('img');
      im.src = img.getAttribute('src'); im.alt = img.alt; im.width = img.getAttribute('width'); im.height = img.getAttribute('height'); im.decoding = 'async';
      var cap = document.createElement('figcaption'); cap.textContent = document.getElementById('legenda-telas').textContent;
      fig.setAttribute('tabindex', '-1');
      fig.appendChild(im); fig.appendChild(cap); corpo.appendChild(fig);
    }

    function telaPorNome(nome) { var b = document.querySelector('[data-tela="' + nome + '"]'); return b ? b.querySelector('img') : null; }

    function abrirUI() {
      if (dlg.open) return;
      fechando = false; dlg.classList.remove('fechando');
      dlg.showModal();
    }
    function abrirFluxo(slug, de, empilhar, trocar) {
      if (!porSlug(slug)) return;
      if (de) origem = de;
      var jaAberto = dlg.open;
      preencherFluxo(slug);
      abrirUI();
      dlg.scrollTop = 0;
      var url = '#fluxo-' + slug;
      if (empilhar && !jaAberto) { history.pushState({ m: 1 }, '', url); empilhou = true; }
      else if (trocar || jaAberto) history.replaceState(empilhou ? { m: 1 } : null, '', url);
      h2.focus({ preventScroll: true });
    }
    function abrirTela(nome, de, empilhar) {
      var img = telaPorNome(nome); if (!img) return;
      if (de) origem = de;
      var jaAberto = dlg.open;
      preencherTela(nome, img);
      abrirUI();
      if (empilhar && !jaAberto) { history.pushState({ m: 1 }, '', '#tela-' + nome); empilhou = true; }
      var fg = corpo.querySelector('.m-fig'); if (fg) fg.focus({ preventScroll: true });
    }
    function fecharUI() {
      if (!dlg.open || fechando) return;
      var fim = function () {
        parar(); dlg.close(); dlg.classList.remove('fechando'); fechando = false; empilhou = false;
        var alvo = modoAtual === 'tela' ? document.querySelector('[data-tela="' + slugAtual + '"]') : (minis[slugAtual] && minis[slugAtual].btn);
        if (!alvo || !document.contains(alvo)) alvo = origem;
        if (alvo && document.contains(alvo)) alvo.focus({ preventScroll: true });
      };
      if (reduzido) { fim(); return; }
      fechando = true; dlg.classList.add('fechando');
      setTimeout(fim, 130);
    }
    function pedirFechar() {
      if (empilhou && history.state && history.state.m) history.back();
      else { history.replaceState(null, '', location.pathname + location.search); fecharUI(); }
    }
    bFechar.addEventListener('click', pedirFechar);
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); pedirFechar(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) pedirFechar(); });

    function doHash(inicial) {
      var h = location.hash, m;
      if ((m = /^#fluxo-(.+)$/.exec(h)) && porSlug(m[1])) { abrirFluxo(m[1], null, false); return true; }
      if ((m = /^#tela-(.+)$/.exec(h)) && telaPorNome(m[1])) { abrirTela(m[1], null, false); return true; }
      return false;
    }
    window.addEventListener('popstate', function () {
      empilhou = !!(history.state && history.state.m); // entrada criada por esta página
      if (!doHash()) fecharUI();
    });

    document.querySelectorAll('[data-tela]').forEach(function (b) {
      b.addEventListener('click', function () { abrirTela(b.getAttribute('data-tela'), b, true); });
    });

    // ----- inicialização: título das seções e abertura direta pelo hash -----
    if (window.Efeitos) document.querySelectorAll('.cab h2').forEach(function (h) { window.Efeitos.revelar(h); });
    doHash(true);
    empilhou = false; // carregou já com o hash: fechar tira o hash sem empilhar
  }

  function montarVideo() {
    var slug = new URLSearchParams(location.search).get('wf') || (FLUXOS[0] && FLUXOS[0].slug);
    var f = porSlug(slug);
    if (!f) return;
    var tit = document.getElementById('v-titulo');
    tit.textContent = f.titulo + ' ';
    tit.appendChild(pilula(f.rotulo, 'v-pilula ' + classeSelo(f)));
    document.getElementById('v-texto').textContent = f.texto;
    var h = construir(f, 'h');
    document.getElementById('v-palco').appendChild(h.svg);
    registro[f.slug] = { h: h, v: null, dur: h.tempo.duracao, f: f, forcar: true, titulo: tit };
    render(f, 0);
  }

  function iniciar() {
    var video = document.body.getAttribute('data-modo') === 'video';
    if (video) montarVideo(); else montarPagina();
    window.__portfolio = {
      seek: function (slug, t) { var r = registro[slug]; if (r) render(r.f, Math.max(0, Math.min(t, r.dur - 1))); },
      duracao: function (slug) { var r = registro[slug]; return r ? r.dur : 0; }
    };
  }
  var fontes = [document.fonts.load('600 17px Inter'), document.fonts.load('400 13px Inter')];
  Promise.all(fontes).catch(function () {}).then(function () { return document.fonts.ready; }).then(iniciar, iniciar);
})();
