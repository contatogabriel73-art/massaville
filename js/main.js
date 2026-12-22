/* =========================================================
   MASSAVILLE · scripts do site (JavaScript puro)
   ========================================================= */
(function () {
  'use strict';

  var C = window.MASSAVILLE_CONFIG || {};
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) doc.classList.add('reduce');

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function fmt(n, d) { return n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function num(v) { v = String(v || '').trim().replace(/\s/g, '').replace(',', '.'); var n = parseFloat(v); return isFinite(n) ? n : NaN; }

  /* ---------------- WhatsApp e contatos ---------------- */
  function waLink(msg) {
    return 'https://wa.me/' + String(C.whatsapp || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(msg || C.mensagemPadrao || '');
  }
  function setWa(a, msg) { a.href = waLink(msg); a.target = '_blank'; a.rel = 'noopener'; }

  $$('[data-wa]').forEach(function (a) { setWa(a, a.getAttribute('data-wa') || C.mensagemPadrao); });
  $$('[data-produto]').forEach(function (a) {
    var p = a.getAttribute('data-produto');
    setWa(a, 'Olá, Massaville! Gostaria de um orçamento de *' + p + '*.\nQuantidade aproximada: \nCidade da entrega: ');
    a.setAttribute('aria-label', 'Fazer orçamento de ' + p + ' pelo WhatsApp');
  });

  var tel = $('#telLink');
  if (tel && C.telefone) { tel.href = 'tel:+' + String(C.telefone).replace(/\D/g, ''); tel.textContent = C.telefoneExibicao || C.telefone; }
  var waTxt = $('#waTxt');
  if (waTxt && C.whatsappExibicao) waTxt.textContent = C.whatsappExibicao;
  if (C.endereco) {
    var e = C.endereco, end = e.rua + ', ' + e.bairro + ', ' + e.cidade + '/' + e.uf + ', CEP ' + e.cep;
    var endTxt = $('#endTxt'); if (endTxt) endTxt.textContent = end;
    var maps = $('#mapsLink'); if (maps) maps.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.rua + ' ' + e.bairro + ' ' + e.cidade + ' ' + e.uf);
  }
  // Telefone no SEO (dados estruturados)
  try {
    var ld = $('#ldjson'), data = JSON.parse(ld.textContent);
    if (C.telefone) data.telephone = '+' + String(C.telefone).replace(/\D/g, '');
    ld.textContent = JSON.stringify(data);
  } catch (err) { /* ignora */ }

  var anos = $('#anos');
  if (anos) anos.textContent = '+' + (new Date().getFullYear() - 2010);

  /* ---------------- Menu ---------------- */
  var burger = $('#burger'), menu = $('#menu'), topo = $('#topo');
  function closeMenu() { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menu'); }
  burger.addEventListener('click', function () {
    var open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    topo.classList.add('is-solid');
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeMenu(); });

  // Link ativo conforme a seção visível
  var links = $$('.menu a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { var s = $(l.getAttribute('href')); if (s) secObs.observe(s); });

    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); revObs.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach(function (el) { revObs.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- FILME: vídeo contínuo controlado pela rolagem (estilo do site do café) ---------------- */
  var film = $('#inicio'), canvas = $('#heroCanvas'), ctx = canvas.getContext('2d');
  var beats = $$('.beat', film), ftags = $('#ftags'), filmBar = $('#filmBar'), hint = $('#scrollHint');
  var loader = $('#loader'), pin = $('.film__pin', film);
  var NE = 5;                                   // 5 clipes: areia, cal, água, mistura, argamassa
  if ('scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  var unit = (window.CSS && CSS.supports && CSS.supports('height', '1svh')) ? 'svh' : 'vh';
  if (C.alturaAnimacaoTelas) film.style.height = (C.alturaAnimacaoTelas * 100) + unit;

  // Rolagem suave (Lenis), igual ao site do café
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ duration: 1.2, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    (function rafLenis(t) { lenis.raf(t); requestAnimationFrame(rafLenis); })(performance.now());
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id === '#' || !lenis) return;
      var alvo = $(id); if (!alvo) return;
      e.preventDefault();
      var hh = topo.offsetHeight;
      lenis.scrollTo(id === '#inicio' ? 0 : alvo.getBoundingClientRect().top + scrollY - hh, { duration: 1.6 });
    });
  });

  // Carregamento: sai quando o 1º quadro está pronto (mín. 1,2 s, máx. 4 s)
  var t0 = performance.now(), loaderFeito = false;
  document.body.classList.add('is-loading');
  function hideLoader() {
    if (loaderFeito) return; loaderFeito = true;
    setTimeout(function () {
      loader.classList.add('is-done');
      document.body.classList.remove('is-loading');
      if (lenis) lenis.resize();
    }, Math.max(0, 1200 - (performance.now() - t0)));
  }
  setTimeout(hideLoader, 4000);

  var FR = null, set = null, count = 0, limites = [], imgs = [], loadedFlags = null;
  var mobile = window.matchMedia('(max-width: 767px)').matches;
  var estatico = false, filmP = 0, topos = [], desenhado = '', bgColor = '#2a2018';
  var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);

  // Celular lento, economia de dados ou "reduzir movimento": imagem estática no lugar da animação
  function deveSerEstatico() {
    var c = navigator.connection || {};
    if (/[?&]estatico=1/.test(location.search)) return true;   // para testar: site/?estatico=1
    if (c.saveData) return true;
    var tipo = c.effectiveType || '';
    if (/(^|-)2g$/.test(tipo)) return true;
    if (tipo === '3g' && mobile && c.downlink && c.downlink < 1) return true;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
    return reduce;
  }

  function frameSrc(i) { return set.dir + 'f_' + String(i + 1).padStart(4, '0') + '.' + (FR.ext || 'webp'); }

  function celular() { return innerWidth <= 899; }

  // A câmera desce de cena em cena: cada etapa fica embaixo da anterior.
  // camera() devolve a posição de 0 (areia) a 4 (parede): anda devagar enquanto o texto
  // está na tela e desce mais rápido no intervalo entre uma etapa e outra.
  function camera(p) {
    var u = clamp(p * NE - 0.5, 0, NE - 1), c = Math.floor(u), t = u - c;
    var s = t * t * t * (t * (t * 6 - 15) + 10);
    return c + 0.3 * t + 0.7 * s;
  }
  // Frame de cada cena: o vídeo da etapa toca enquanto ela atravessa a tela
  function frameDaCena(i, p) {
    var d = p * NE - 0.5 - i;                              // 0 = cena no centro da sua etapa
    var de = i === 0 ? -0.5 : -0.7, ate = i === NE - 1 ? 0.45 : 0.7;
    var t = clamp((d - de) / (ate - de), 0, 1);
    if (i === NE - 1) t = 0.3 + 0.7 * t;                   // pula a caçamba repetida e já entra com a colher
    var a = limites[i], b = limites[i + 1] - 1;
    return a + t * (b - a);
  }
  function nearestLoaded(i) {
    if (loadedFlags[i]) return i;
    for (var d = 1; d < count; d++) {
      if (i - d >= 0 && loadedFlags[i - d]) return i - d;
      if (i + d < count && loadedFlags[i + d]) return i + d;
    }
    return -1;
  }

  // Usa a cor do fundo do próprio vídeo na página, para o vídeo se fundir com ela (sem emenda)
  function pegarCorDeFundo(img) {
    var c = document.createElement('canvas'); c.width = c.height = 1;
    var g = c.getContext('2d');
    g.drawImage(img, img.naturalWidth * .04, img.naturalHeight * .2, img.naturalWidth * .08, img.naturalHeight * .25, 0, 0, 1, 1);
    var d = g.getImageData(0, 0, 1, 1).data;
    bgColor = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
    document.documentElement.style.setProperty('--film-bg', bgColor);
    var lum = (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
    document.body.classList.toggle('film-claro', lum > 0.55);
    var logo = $('.topo__logo img');
    if (logo) logo.src = lum > 0.55 ? 'assets/logo-escura.webp' : 'assets/logo-branca.webp';
  }

  function sizeFilm() {
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    topos = beats.map(function (b) { return b.offsetTop / (canvas.clientHeight || 1); });
    desenhado = ''; drawFilm();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sizeFilm(); });

  // Tamanho das cenas: no computador cobrem a tela (objeto à direita, texto à esquerda);
  // no celular a ação fica em cima e o texto embaixo.
  function layout(img) {
    var cw = canvas.width, ch = canvas.height, wide = cw / ch > 1.1;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    if (!wide && celular()) {
      // Celular: cada cena termina logo abaixo do começo do seu texto; a parede final cobre a tela toda
      var cenas = [], mundo = 0;
      for (var k = 0; k < NE; k++) {
        var fim = k === NE - 1 ? ch : topos[k] * ch + ch * .05, hc = Math.max(fim, cw * ih / iw), wc = hc * iw / ih;
        cenas.push({ x: clamp(cw / 2 - wc * (iw > ih ? .587 : .5), cw - wc, 0), y: fim - hc, w: wc, h: hc, mundo: mundo });
        mundo += hc * .84;
      }
      return { cenas: cenas, cw: cw, ch: ch, wide: false };
    }
    var h = wide ? Math.max(ch * 1.2, cw * ih / iw) : Math.max(ch * .8, cw * ih / iw);
    var w = h * iw / ih, foco = wide ? (celular() ? .75 : .62) : .5;
    return { x: clamp(cw * foco - w / 2, cw - w, 0), y: wide ? (ch - h) / 2 : 0, w: w, h: h, passo: h * .84, cw: cw, ch: ch, wide: wide };
  }
  // Véu na cor da página atrás do texto, para ele ficar legível
  function entre(cam, f) {                                // valor intermediário entre a cena atual e a próxima
    var i = Math.min(NE - 2, Math.floor(cam)), t = cam - i;
    return f(i) * (1 - t) + f(i + 1) * t;
  }
  function camY(L, cam) { return entre(cam, function (i) { return L.cenas[i].mundo - L.cenas[i].y; }); }
  function veu(L, cam) {
    if (L.cenas) {                                        // celular: escurece só atrás do texto, o resto do vídeo fica limpo
      var tt = entre(cam, function (i) { return topos[i] * L.ch; }), ini = tt - L.ch * .07;
      var cor = function (a) { return bgColor.replace('rgb(', 'rgba(').replace(')', ',' + a + ')'); };
      var g = ctx.createLinearGradient(0, ini, 0, L.ch), q = (tt - ini) / (L.ch - ini);
      g.addColorStop(0, cor(0)); g.addColorStop(q, cor(.72)); g.addColorStop(Math.min(1, q + .25), cor(.9)); g.addColorStop(1, cor(1));
      ctx.fillStyle = g; ctx.fillRect(0, ini, L.cw, L.ch - ini);
      return;
    }
    var meia = bgColor.replace('rgb(', 'rgba(').replace(')', ',.55)'), zero = bgColor.replace('rgb(', 'rgba(').replace(')', ',0)');
    var v = L.wide ? ctx.createLinearGradient(0, 0, L.cw * .55, 0) : ctx.createLinearGradient(0, L.ch, 0, L.ch * .36);
    v.addColorStop(0, bgColor); v.addColorStop(.45, L.wide ? meia : bgColor.replace('rgb(', 'rgba(').replace(')', ',.86)')); v.addColorStop(1, zero);
    ctx.fillStyle = v; ctx.fillRect(0, 0, L.cw, L.ch);
  }

  // Sem frames: gradiente de teste fundindo as cores das fases
  var testeCores = [['#d8b27d', '#7a5532'], ['#f4f0e6', '#b9b2a4'], ['#8fc0d4', '#2f5566'], ['#b7ab97', '#5f564b'], ['#a9a59e', '#3d3a36']];
  function mixCor(a, b, t) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), out = 0;
    for (var k = 16; k >= 0; k -= 8) out = out * 256 + Math.round(((A >> k) & 255) * (1 - t) + ((B >> k) & 255) * t);
    return '#' + ('00000' + out.toString(16)).slice(-6);
  }
  function drawTest(p) {
    var cw = canvas.width, ch = canvas.height, x = clamp(p, 0, 1) * NE - 0.5;
    var i = clamp(Math.floor(x), 0, NE - 1), j = Math.min(NE - 1, i + 1), t = clamp(x - i, 0, 1);
    t = t * t * (3 - 2 * t);
    var a = testeCores[i], b = testeCores[j], g = ctx.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, mixCor(a[0], b[0], t)); g.addColorStop(1, mixCor(a[1], b[1], t));
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  }

  // Desenha as cenas visíveis. O topo de cada uma se dissolve sobre o fim da anterior, sem linha de corte.
  var folha = document.createElement('canvas'), fx = folha.getContext('2d');
  function pintaCena(g, L, y, f) {
    var i = nearestLoaded(Math.round(f));
    if (i < 0) return false;
    g.drawImage(imgs[i], L.x, y, L.w, L.h);
    return true;
  }
  function drawFilm() {
    if (!set) { var kt = 't' + filmP.toFixed(4); if (kt !== desenhado) { drawTest(filmP); desenhado = kt; } return; }
    var key = (estatico ? 'e' : filmP.toFixed(5)) + ':' + canvas.width + 'x' + canvas.height;
    if (key === desenhado) return;
    var base = nearestLoaded(estatico ? count - 1 : 0);
    if (base < 0) return;
    var L = layout(imgs[base]);
    ctx.fillStyle = bgColor; ctx.fillRect(0, 0, L.cw, L.ch);
    if (estatico) pintaCena(ctx, L.cenas ? L.cenas[NE - 1] : L, L.cenas ? L.cenas[NE - 1].y : L.y, count - 1);
    else {
      var cam = camera(filmP), de = Math.max(0, Math.floor(cam) - 1), ate = Math.min(NE - 1, Math.ceil(cam) + 1);
      if (folha.width !== L.cw || folha.height !== L.ch) { folha.width = L.cw; folha.height = L.ch; }
      for (var i = de; i <= ate; i++) {
        var K = L.cenas ? L.cenas[i] : L, y = L.cenas ? K.mundo - camY(L, cam) : L.y + (i - cam) * L.passo;
        if (y >= L.ch || y + K.h <= 0) continue;
        if (i === 0) { pintaCena(ctx, K, y, frameDaCena(i, filmP)); continue; }
        fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, L.cw, L.ch);
        if (!pintaCena(fx, K, y, frameDaCena(i, filmP))) continue;
        var m = fx.createLinearGradient(0, y, 0, y + K.h * .155);
        m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, 'rgba(0,0,0,.55)'); m.addColorStop(1, '#000');
        fx.globalCompositeOperation = 'destination-in'; fx.fillStyle = m; fx.fillRect(0, 0, L.cw, L.ch);
        ctx.drawImage(folha, 0, 0);
      }
    }
    veu(L, estatico ? NE - 1 : camera(filmP));
    desenhado = key;
  }

  // Opacidade de cada texto: aparece no trecho do seu clipe e some no intervalo entre clipes
  function beatAlpha(p, from, to) {
    var f = .04;
    if (p < from - f || p > to + f) return 0;
    if (p < from) return (p - (from - f)) / f;
    if (p > to) return 1 - (p - to) / f;
    return 1;
  }
  function updateFilm() {
    var total = film.offsetHeight - pin.offsetHeight;     // altura fixa: a barra do navegador não faz o vídeo pular
    filmP = total > 0 ? clamp(-film.getBoundingClientRect().top / total, 0, 1) : 0;
    filmBar.style.transform = 'scaleX(' + filmP + ')';
    if (hint) hint.style.opacity = scrollY > 40 ? 0 : 1;
    var cel = celular(), etapa = Math.min(NE - 1, Math.floor(filmP * NE));
    beats.forEach(function (b, i) {
      if (cel) {                                          // um texto por vez, trocado pelo CSS
        b.style.opacity = b.style.transform = '';
        b.classList.toggle('on', i === etapa);
        b.setAttribute('aria-hidden', String(i !== etapa));
        return;
      }
      var from = +b.dataset.from, to = +b.dataset.to;
      var al = i === 0 && filmP <= from ? 1 : beatAlpha(filmP, from, to);
      b.style.opacity = al;
      b.style.transform = 'translateY(calc(-46% + ' + ((filmP > to ? -1 : 1) * (1 - al) * 70) + 'px))';
      b.classList.toggle('on', al > .5);
      b.setAttribute('aria-hidden', String(al <= .5));
    });
    ftags.classList.toggle('in', filmP > .86);
    document.body.classList.toggle('no-filme', film.getBoundingClientRect().bottom > innerHeight * .6);
    topo.classList.toggle('is-solid', film.getBoundingClientRect().bottom < 80 || menu.classList.contains('is-open'));
  }

  // Ordem "grossa → fina" de um trecho: primeiro 1 a cada 16, depois 8, 4, 2, 1
  function grossoParaFino(a, b, seen, out) {
    var step = 1; while (step * 2 <= (b - a) / 8) step *= 2;
    for (; step >= 1; step /= 2) for (var i = a; i < b; i += step) if (!seen[i]) { seen[i] = 1; out.push(i); }
  }

  function startFrames() {
    set = mobile && FR.mobile ? FR.mobile : FR.desktop;
    count = set.count || FR.count;
    var lim = set.limites || FR.limites;
    limites = (lim && lim.length === NE + 1) ? lim.slice() : [0, 1, 2, 3, 4, 5].map(function (i) { return Math.round(i * count / NE); });
    imgs = new Array(count); loadedFlags = new Uint8Array(count);
    estatico = deveSerEstatico();
    var order = [], seen = new Uint8Array(count);
    if (estatico) { order = [count - 1]; film.classList.add('film--estatico'); }
    else { seen[0] = 1; order.push(0); grossoParaFino(0, limites[1], seen, order); grossoParaFino(0, count, seen, order); }
    var primeiro = order[0], next = 0, active = 0, max = mobile ? 4 : 6;
    function pump() {
      while (active < max && next < order.length) {
        (function (i) {
          var img = new Image(); img.decoding = 'async'; active++;
          img.onload = img.onerror = function (ev) {
            active--;
            if (ev.type === 'load') {
              loadedFlags[i] = 1; imgs[i] = img;
              if (i === primeiro) { pegarCorDeFundo(img); hideLoader(); }
              desenhado = '';
            } else if (i === primeiro) hideLoader();
            pump();
          };
          img.src = frameSrc(i);
        })(order[next++]);
      }
    }
    pump();
  }

  function startTest() { set = null; desenhado = ''; hideLoader(); }

  // Lê frames/frames.js (gerado pelo script). Sem ele, usa o gradiente de teste.
  (function boot() {
    sizeFilm(); updateFilm();
    var s = document.createElement('script');
    s.src = 'frames/frames.js?v=' + Date.now();
    s.onload = function () {
      FR = window.MASSAVILLE_FRAMES;
      if (FR && FR.desktop && ((FR.desktop.count || FR.count) > 0)) startFrames(); else startTest();
    };
    s.onerror = startTest;
    document.head.appendChild(s);
  })();

  (function loop() { drawFilm(); requestAnimationFrame(loop); })();
  window.addEventListener('scroll', updateFilm, { passive: true });
  var rT; window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(function () { sizeFilm(); updateFilm(); }, 120); });

  /* ---------------- Calculadora ---------------- */
  var form = $('#calcForm');
  if (form && C.calculadora) {
    var K = C.calculadora, dec = K.casasDecimais == null ? 2 : K.casasDecimais;
    var areaIn = $('#area'), espIn = $('#esp'), espLabel = $('#espLabel'), prodIn = $('#produto');
    var valor = $('#calcValor'), detalhe = $('#calcDetalhe'), waBtn = $('#calcWa');

    function servico() { return $('input[name="servico"]:checked', form).value; }
    function aplicaServico() {
      var cfg = K[servico()];
      espLabel.textContent = cfg.rotuloEspessura;
      espIn.value = String(cfg.espessuraPadraoCm).replace('.', ',');
      espIn.setAttribute('min', cfg.espessuraMinCm); espIn.setAttribute('max', cfg.espessuraMaxCm);
      calcular();
    }
    function calcular() {
      var sv = servico(), cfg = K[sv], area = num(areaIn.value), esp = num(espIn.value);
      var ok = area > 0 && esp > 0;
      if (!ok) {
        valor.textContent = '—';
        detalhe.textContent = 'Preencha a área e a espessura para calcular.';
        waBtn.setAttribute('aria-disabled', 'true'); waBtn.removeAttribute('href');
        return;
      }
      var base = sv === 'reboco' ? area * esp / 100 : area * cfg.consumoPorM2PorCm * esp;
      var perda = cfg.perda || 0, total = base * (1 + perda);
      var foraFaixa = esp < cfg.espessuraMinCm || esp > cfg.espessuraMaxCm;
      valor.textContent = '≈ ' + fmt(total, dec) + ' m³';
      detalhe.textContent = cfg.nome + ' · ' + fmt(area, area % 1 ? 1 : 0) + ' m² × ' + fmt(esp, esp % 1 ? 1 : 0) + ' cm' +
        (perda ? ' · inclui ' + Math.round(perda * 100) + '% de perda' : '') +
        (foraFaixa ? ' · espessura fora do comum (' + fmt(cfg.espessuraMinCm, 1) + ' a ' + fmt(cfg.espessuraMaxCm, 1) + ' cm), confira' : '');
      var msg = 'Olá, Massaville! Fiz uma estimativa na calculadora do site:\n' +
        '• Serviço: ' + cfg.nome + '\n' +
        '• Área: ' + fmt(area, area % 1 ? 1 : 0) + ' m²\n' +
        '• ' + cfg.rotuloEspessura.replace(/ \(cm\)$/, '') + ': ' + fmt(esp, esp % 1 ? 1 : 0) + ' cm\n' +
        (prodIn.value ? '• Produto: ' + prodIn.value + '\n' : '• Produto: preciso de orientação\n') +
        '• Estimativa: ' + fmt(total, dec) + ' m³\n\n' +
        'Podem confirmar a quantidade e o valor?';
      setWa(waBtn, msg);
      waBtn.setAttribute('aria-disabled', 'false');
    }
    $$('input[name="servico"]', form).forEach(function (r) { r.addEventListener('change', aplicaServico); });
    [areaIn, espIn].forEach(function (i) { i.addEventListener('input', calcular); });
    prodIn.addEventListener('change', calcular);
    form.addEventListener('submit', function (ev) { ev.preventDefault(); });
    aplicaServico();
  }

  /* ---------------- Formulário de contato → WhatsApp ---------------- */
  var cf = $('#contatoForm');
  if (cf) cf.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!cf.reportValidity()) return;
    var nome = $('#cNome').value.trim(), cid = $('#cCidade').value.trim(), msg = $('#cMsg').value.trim();
    var txt = 'Olá, Massaville! Meu nome é ' + nome + '.' + (cid ? '\nCidade da obra: ' + cid + '.' : '') + '\n\n' + msg;
    window.open(waLink(txt), '_blank', 'noopener');
  });

  /* ---------------- Cidades: mapa real (Leaflet + OpenStreetMap) ---------------- */
  var mapaBox = $('#mapa'), chips = $$('#cidList .chip');
  if (C.endereco) {
    var dest = encodeURIComponent(C.endereco.rua + ', ' + C.endereco.bairro + ', ' + C.endereco.cidade + ' - ' + C.endereco.uf);
    $('#rotaGoogle').href = 'https://www.google.com/maps/dir/?api=1&destination=' + dest;
    $('#rotaWaze').href = 'https://waze.com/ul?q=' + dest + '&navigate=yes';
    $('.mapa__end').textContent = C.endereco.rua + ', ' + C.endereco.bairro + ', ' + C.endereco.cidade + '/' + C.endereco.uf;
  }
  function montaMapa() {
    var L = window.L, pos = C.fabrica || { lat: -26.41240, lng: -48.79614 };
    mapaBox.innerHTML = '';
    // Roda do mouse e arrasto com um dedo continuam rolando a página; dois dedos ou +/- dão zoom
    var mapa = L.map(mapaBox, { scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
    var pontos = [[pos.lat, pos.lng]];
    var desvio = { left: [-8, 0], right: [8, 0], top: [0, -8], bottom: [0, 8] };
    var marcas = chips.map(function (chip) {
      var ll = [+chip.dataset.lat, +chip.dataset.lng], lado = chip.dataset.lado; pontos.push(ll);
      return L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2.5, fillColor: '#8a5a3b', fillOpacity: 1 }).addTo(mapa)
        .bindTooltip(chip.textContent.trim(), { permanent: true, direction: lado, offset: desvio[lado], className: 'mapa__nome' });
    });
    L.marker([pos.lat, pos.lng], {
      icon: L.divIcon({ className: 'mapa__pino', iconSize: [34, 44], iconAnchor: [17, 43], html: '<svg viewBox="0 0 34 44"><path d="M17 43C17 43 32 27 32 16A15 15 0 1 0 2 16C2 27 17 43 17 43Z" fill="#f2a43a" stroke="#1f1a15" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#1f1a15"/></svg>' }),
      title: 'Fábrica Massaville', alt: 'Fábrica Massaville', zIndexOffset: 1000
    }).addTo(mapa).bindTooltip('Massaville', { permanent: true, direction: 'left', offset: [-16, -26], className: 'mapa__nome mapa__nome--base' });
    function verTudo() { mapa.fitBounds(pontos, { paddingTopLeft: [54, 30], paddingBottomRight: [46, 30] }); }   // folga dos lados para os nomes não cortarem
    verTudo();
    var ativo = -1;
    function marca(i) {
      ativo = i;
      chips.forEach(function (c, k) { c.classList.toggle('is-hot', k === i); c.setAttribute('aria-pressed', String(k === i)); });
      marcas.forEach(function (m, k) { m.setStyle({ fillColor: k === i ? '#f2a43a' : '#8a5a3b' }); m.setRadius(k === i ? 10 : 7); });
    }
    function escolhe(i) {
      if (i === ativo) { marca(-1); verTudo(); return; }   // segundo toque volta para a região toda
      marca(i); mapa.setView(marcas[i].getLatLng(), 12, { animate: !reduce });
    }
    chips.forEach(function (c, i) {
      c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', function () { escolhe(i); });
      marcas[i].on('click', function () { escolhe(i); });
    });
    window.addEventListener('resize', function () { mapa.invalidateSize(); if (ativo < 0) verTudo(); });
  }
  function carregaMapa() {
    var base = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet';
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + '.css';
    var js = document.createElement('script'); js.src = base + '.js';
    function falhou() { mapaBox.innerHTML = '<p class="mapa__aviso">Não foi possível carregar o mapa. Use os botões abaixo para ver a rota.</p>'; }
    css.onload = function () { document.head.appendChild(js); };
    css.onerror = js.onerror = falhou; js.onload = montaMapa;
    document.head.appendChild(css);
  }
  // Só carrega quando a pessoa chega perto da seção
  if (mapaBox && 'IntersectionObserver' in window) {
    var mapObs = new IntersectionObserver(function (en) {
      if (en.some(function (e) { return e.isIntersecting; })) { mapObs.disconnect(); carregaMapa(); }
    }, { rootMargin: '600px 0px' });
    mapObs.observe(mapaBox);
  } else if (mapaBox) carregaMapa();
})();
