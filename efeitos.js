// Efeitos adaptados (reescritos em JS puro) de React Bits — https://github.com/DavidHDev/react-bits
// Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0.
// Uso permitido dentro de site/produto; proibido vender ou redistribuir os componentes em si.
//
// Quatro efeitos discretos, todos em JS e CSS próprios:
//   1. pontos      (Backgrounds/DotGrid)            fundo da página
//   2. spotlight   (Components/SpotlightCard, borda) só põe --x/--y; o anel é CSS (.painel::after)
//   3. dividir     (TextAnimations/SplitText, rise)  título da página e do vídeo
//   4. contar      (TextAnimations/CountUp)          selo "N nós no original"
(function () {
  'use strict';

  // ---------- curvas da marca ----------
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
  var SAIDA = bez(0.3, 0, 0.8, 0.15);

  var video = document.body.getAttribute('data-modo') === 'video';
  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  var reduzido = mq('(prefers-reduced-motion: reduce)');
  var ponteiroFino = mq('(hover: hover) and (pointer: fine)');

  // ---------- 1. pontos (fundo) ----------
  var PASSO = 48, RAIO_PONTO = 1.1, ALCANCE = 160, DESLOC = 5, RETORNO = 600;
  var ALFA_BASE = 0.16, ALFA_MAX = 0.5;

  function pontos(opcoes) {
    var comPonteiro = !!(opcoes && opcoes.ponteiro);
    var cv = document.createElement('canvas');
    cv.id = 'pontos';
    cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    var g = cv.getContext('2d');
    var larg = 0, alt = 0, dpr = 1, cols = 0, lins = 0, ds = [];
    var px = -9999, py = -9999, rodando = false;

    function medir() {
      larg = document.documentElement.clientWidth;
      alt = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      cv.width = Math.round(larg * dpr);
      cv.height = Math.round(alt * dpr);
      cols = Math.ceil(larg / PASSO) + 1;
      lins = Math.ceil(alt / PASSO) + 1;
      var n = cols * lins, i;
      ds = new Array(n);
      for (i = 0; i < n; i++) ds[i] = { s: 0, s0: 0, ret: 0, dx: 0, dy: 0 };
    }

    function desenhar(agora) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, larg, alt);
      var ativo = false, c, l, i, d, x, y;
      // pontos em repouso num caminho só
      g.fillStyle = 'rgba(247,248,252,' + ALFA_BASE + ')';
      g.beginPath();
      for (l = 0; l < lins; l++) for (c = 0; c < cols; c++) {
        d = ds[l * cols + c];
        if (d.s > 0.002) continue;
        x = c * PASSO + PASSO / 2; y = l * PASSO + PASSO / 2;
        g.moveTo(x + RAIO_PONTO, y);
        g.arc(x, y, RAIO_PONTO, 0, 6.2832);
      }
      g.fill();
      // pontos influenciados, um a um
      for (l = 0; l < lins; l++) for (c = 0; c < cols; c++) {
        i = l * cols + c; d = ds[i];
        if (d.s <= 0.002) continue;
        ativo = true;
        x = c * PASSO + PASSO / 2 + d.dx * DESLOC * d.s;
        y = l * PASSO + PASSO / 2 + d.dy * DESLOC * d.s;
        g.fillStyle = 'rgba(247,248,252,' + (ALFA_BASE + (ALFA_MAX - ALFA_BASE) * d.s).toFixed(3) + ')';
        g.beginPath();
        g.arc(x, y, RAIO_PONTO, 0, 6.2832);
        g.fill();
      }
      return ativo;
    }

    function passo(agora) {
      var c, l, d, x, y, dist, alvo, ret, antes, mexeu = false;
      for (l = 0; l < lins; l++) for (c = 0; c < cols; c++) {
        d = ds[l * cols + c];
        x = c * PASSO + PASSO / 2; y = l * PASSO + PASSO / 2;
        dist = Math.hypot(x - px, y - py);
        alvo = 0;
        if (dist < ALCANCE) { var u = 1 - dist / ALCANCE; alvo = u * u * (3 - 2 * u); }
        antes = d.s;
        if (alvo > 0 && dist > 0.5) { d.dx = (x - px) / dist; d.dy = (y - py) / dist; }
        if (alvo >= d.s) { d.s = alvo; d.ret = 0; }
        else {
          if (!d.ret) { d.ret = agora; d.s0 = d.s; }
          ret = d.s0 * (1 - SAIDA((agora - d.ret) / RETORNO));
          if (ret <= alvo) { d.s = alvo; d.ret = 0; }
          else d.s = ret;
          if (d.s < 0.002) { d.s = 0; d.ret = 0; }
        }
        if (d.s !== antes || d.ret) mexeu = true;
      }
      return mexeu;
    }

    function quadro(agora) {
      if (modalAberto()) { rodando = false; return; } // com o modal aberto o fundo não anima
      var mexeu = passo(agora);
      desenhar(agora);
      if (mexeu) requestAnimationFrame(quadro); else rodando = false; // assentou: parado, não gasta quadro
    }
    function modalAberto() { return !!document.querySelector('dialog[open]'); }
    function acordar() { if (!rodando && !modalAberto()) { rodando = true; requestAnimationFrame(quadro); } }

    medir();
    desenhar(0);
    window.addEventListener('resize', function () { medir(); desenhar(0); if (comPonteiro) acordar(); });

    if (comPonteiro) {
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        px = e.clientX; py = e.clientY; acordar();
      }, { passive: true });
      document.documentElement.addEventListener('pointerleave', function () { px = -9999; py = -9999; acordar(); });
    }
  }

  // ---------- 2. spotlight (só a borda; o anel é CSS) ----------
  function spotlight(raiz) {
    raiz.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      var p = e.target.closest ? e.target.closest('.spot') : null;
      if (!p) return;
      var r = p.getBoundingClientRect();
      p.style.setProperty('--x', (e.clientX - r.left).toFixed(1) + 'px');
      p.style.setProperty('--y', (e.clientY - r.top).toFixed(1) + 'px');
    }, { passive: true });
  }

  // ---------- 3. dividir texto (rise) ----------
  var ATRASO = 70, DURACAO = 600;
  function dividir(h1) {
    if (h1.__pal) return h1.__pal;
    var rotulo = h1.textContent.replace(/\s+/g, ' ').trim();
    h1.setAttribute('aria-label', rotulo);
    var pal = [], filhos = Array.prototype.slice.call(h1.childNodes), extras = [];
    filhos.forEach(function (n) {
      if (n.nodeType !== 3) { if (n.nodeType === 1) extras.push(n); return; }
      var partes = n.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
      partes.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        var o = document.createElement('span'); o.className = 'pal'; o.setAttribute('aria-hidden', 'true');
        var i = document.createElement('span'); i.className = 'pal-i'; i.textContent = p;
        o.appendChild(i); frag.appendChild(o); pal.push(i);
      });
      n.parentNode.replaceChild(frag, n);
    });
    extras.forEach(function (e) { e.setAttribute('aria-hidden', 'true'); });
    h1.__pal = { palavras: pal, extras: extras };
    return h1.__pal;
  }
  function duracaoTitulo(h1) { var p = dividir(h1); return DURACAO + Math.max(0, p.palavras.length - 1) * ATRASO; }
  // estado puro de t (ms): serve ao relógio da página e ao seek do vídeo
  function tituloEm(h1, t) {
    var p = dividir(h1), i, u, ultimo = 1;
    for (i = 0; i < p.palavras.length; i++) {
      u = ENTRADA((t - i * ATRASO) / DURACAO);
      p.palavras[i].style.transform = u >= 1 ? 'none' : 'translateY(' + (105 * (1 - u)).toFixed(2) + '%)';
      ultimo = u;
    }
    p.extras.forEach(function (e) { e.style.opacity = ultimo.toFixed(3); });
  }
  function tituloAoCarregar(h1) {
    if (reduzido) return;
    var total = duracaoTitulo(h1), t0 = 0, feito = false;
    tituloEm(h1, 0);
    function fim() { if (!feito) { feito = true; tituloEm(h1, total); } }
    function q(agora) {
      if (feito) return;
      if (!t0) t0 = agora;
      var t = agora - t0;
      if (t >= total) { fim(); return; }
      tituloEm(h1, t);
      requestAnimationFrame(q);
    }
    var iniciar = function () { requestAnimationFrame(q); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(iniciar, iniciar); else iniciar();
    setTimeout(fim, total + 2500); // aba em segundo plano não deixa o título escondido
  }

  // ---------- 4. contar (count up) ----------
  function contar(numero, valor, secao) {
    numero.textContent = String(valor);
    if (reduzido || !('IntersectionObserver' in window)) return;
    numero.textContent = '0';
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      var t0 = 0;
      (function q(agora) {
        if (!t0) t0 = agora;
        var u = (agora - t0) / 900;
        if (u >= 1) { numero.textContent = String(valor); return; }
        numero.textContent = String(Math.round(valor * ENTRADA(u)));
        requestAnimationFrame(q);
      })(performance.now());
    }, { threshold: 0.15 });
    io.observe(secao);
  }

  // título de seção: sobe palavra por palavra uma vez, quando entra na tela
  function revelar(h) {
    if (reduzido || !('IntersectionObserver' in window)) return;
    tituloEm(h, 0);
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (x) { return x.isIntersecting; })) return;
      io.disconnect();
      var total = duracaoTitulo(h), t0 = 0;
      (function q(agora) {
        if (!t0) t0 = agora;
        var t = agora - t0;
        if (t >= total) { tituloEm(h, total); return; }
        tituloEm(h, t); requestAnimationFrame(q);
      })(performance.now());
      setTimeout(function () { tituloEm(h, total); }, total + 2500);
    }, { threshold: 0.3 });
    io.observe(h);
  }
  // título do modal: troca o texto e sobe de novo
  function refazer(h, texto) {
    h.__pal = null; h.textContent = texto;
    if (reduzido) return;
    var total = duracaoTitulo(h), t0 = 0;
    tituloEm(h, 0);
    (function q(agora) {
      if (!t0) t0 = agora;
      var t = agora - t0;
      if (h.__pal && h.textContent.replace(/\s+/g, ' ').trim() !== texto) return;
      if (t >= total) { tituloEm(h, total); return; }
      tituloEm(h, t); requestAnimationFrame(q);
    })(performance.now());
    setTimeout(function () { if (h.__pal) tituloEm(h, total); }, total + 800);
  }

  window.Efeitos = { tituloEm: tituloEm, dividir: dividir, contar: contar, duracaoTitulo: duracaoTitulo, revelar: revelar, refazer: refazer };

  // ---------- partida ----------
  pontos({ ponteiro: !video && !reduzido && ponteiroFino });
  if (!video) {
    if (!reduzido && ponteiroFino) spotlight(document);
  }
})();
