/* Ponto de Vista Estúdio: visor com ponto de foco, partículas de luz, álbum que vira página e montador → WhatsApp */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmCel = matchMedia('(max-width: 760px)');
  const mmEmpilha = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
  const mmDeitado = matchMedia('(orientation: landscape) and (max-height: 520px)');
  const mmFino = matchMedia('(hover: hover) and (pointer: fine)');
  let reduz = mmReduz.matches;
  mmReduz.addEventListener('change', e => { reduz = e.matches; acordar(); });
  const ZAP = '5511999021508';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  /* ── palco ─────────────────────────────────────────── */
  const palco = $('#palco'), visor = $('#visor'), quadros = $$('.quadro', visor);
  const textos = $$('.cap-texto'), trilho = $$('.trilho button');
  const gigaTxt = $('.giga-txt'), estado = $('.vi-estado'), contador = $('.vi-n');
  if (mmEmpilha.matches) document.documentElement.classList.add('ck-espera'); // no celular o aviso de cookies espera a pessoa sair do topo
  const GIGA = ['foco', 'sim', 'pista', 'família', 'palco'];
  const N = quadros.length;
  // trecho da rolagem de cada capítulo: o topo é curto, os 4 trabalhos dividem o resto
  const INICIO = 0.1, TRECHO = (1 - INICIO) / (N - 1);
  const ini = i => (i === 0 ? 0 : INICIO + (i - 1) * TRECHO);

  let cap = -1, clicado = -1, carregados = false;
  const foco = { x: .5, y: .46, r: 60 };              // o que está na tela
  const alvo = { x: .5, y: .46, r: 60 };              // para onde vai
  let manualAte = 0, vagaEm = 0, visW = 0, visH = 0, ckH = 0;

  function carregarQuadros() {
    if (carregados) return; carregados = true;
    $$('img[data-src]', visor).forEach(img => {
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.sizes = '(max-width: 760px) 88vw, 46vw'; }
      img.src = img.dataset.src; img.decoding = 'async';
    });
  }

  function medirVisor(i) {
    const ar = parseFloat(quadros[i].dataset.ar) || 1;
    const W = innerWidth, H = innerHeight, barra = mmCel.matches ? 58 : 64;
    const deitado = W > H && H < 520;
    let maxW, maxH;
    if (mmEmpilha.matches && !deitado) {
      // o texto do capítulo fica logo abaixo do visor: o visor cede o espaço que o texto e o aviso de cookies precisam
      const txtH = textos[i] ? textos[i].offsetHeight : 200;
      maxW = W - 2 * Math.max(20, W * .06); maxH = Math.max(150, Math.min(H * .5 - 10, H - ckH - barra - 66 - txtH));
    }
    else if (deitado) { maxW = W * .5; maxH = H - barra - 40; }
    else { maxW = Math.min(W * .5, W - 560); maxH = H - barra - 150; }
    let w = maxW, h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    visW = Math.round(w); visH = Math.round(h);
    palco.style.setProperty('--vw', visW + 'px');
    palco.style.setProperty('--vh', visH + 'px');
  }

  function trocarCap(i) {
    if (i === cap) return;
    cap = i;
    palco.dataset.cap = i;
    quadros.forEach((q, k) => q.classList.toggle('ativo', k === i));
    textos.forEach((t, k) => t.classList.toggle('ativo', k === i));
    trilho.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    gigaTxt.textContent = GIGA[i];
    contador.textContent = String(i + 1).padStart(2, '0');
    medirVisor(i);
    if (i > 0) { alvo.x = +quadros[i].dataset.fx; alvo.y = +quadros[i].dataset.fy; }
    if (i === 0) clicado = -1;
    if (i > 0) document.documentElement.classList.remove('ck-espera');
  }

  function progresso() {
    const r = palco.getBoundingClientRect();
    const total = palco.offsetHeight - innerHeight;
    return { p: clamp(-r.top / total, 0, 1), visivel: r.bottom > 0 && r.top < innerHeight };
  }

  function atualizarPalco(agora) {
    const { p } = progresso();
    if (p > .005) carregarQuadros();
    const i = p < INICIO ? 0 : Math.min(N - 1, 1 + Math.floor((p - INICIO) / TRECHO));
    trocarCap(i);
    const raioCheio = Math.hypot(visW, visH);
    const raioSpot = Math.max(54, Math.min(visW, visH) * .2);
    if (i === 0) {
      // topo: o ponto passeia sozinho e foca onde para; o visitante pode mover
      if (!reduz && agora > manualAte && agora > vagaEm) {
        alvo.x = .22 + Math.random() * .56; alvo.y = .24 + Math.random() * .52;
        vagaEm = agora + 1900 + Math.random() * 1300;
      }
      alvo.r = raioSpot * (1 + Math.min(p / INICIO, 1) * .6);
    } else {
      const t = (p - ini(i)) / TRECHO;            // 0 → 1 dentro do capítulo
      const f = suave((t - .04) / .4);
      alvo.r = reduz ? raioCheio : raioSpot + (raioCheio - raioSpot) * f;
      if (f >= .98 && clicado !== i) { clicado = i; clique(); }
      if (t < .04) clicado = Math.min(clicado, i - 1);
    }
    gigaTxt.style.setProperty('--gx', ((p * 12) % 12 - 6).toFixed(2) + 'vw');
    return p;
  }

  function clique() {
    if (reduz) return;
    visor.classList.remove('clique'); void visor.offsetWidth; visor.classList.add('clique');
    setTimeout(() => visor.classList.remove('clique'), 520);
  }

  function desenharFoco() {
    const k = reduz ? 1 : .085;
    foco.x += (alvo.x - foco.x) * k; foco.y += (alvo.y - foco.y) * k;
    foco.r += (alvo.r - foco.r) * (reduz ? 1 : .12);
    visor.style.setProperty('--fx', foco.x.toFixed(4));
    visor.style.setProperty('--fy', foco.y.toFixed(4));
    visor.style.setProperty('--fr', foco.r.toFixed(1));
    const parado = Math.hypot(alvo.x - foco.x, alvo.y - foco.y) < .01;
    const cheio = foco.r > Math.hypot(visW, visH) * .9;
    visor.classList.toggle('focado', parado);
    visor.classList.toggle('cheio', cheio && cap > 0);
    const txt = cap === 0 ? (parado ? 'foco' : 'procurando foco') : (cheio ? 'foto feita' : 'focando');
    if (estado.textContent !== txt) estado.textContent = txt;
  }

  // ponteiro: no PC o ponto segue o mouse sobre o visor; no toque, toque para focar
  function moverPara(e) {
    const r = visor.getBoundingClientRect();
    alvo.x = clamp((e.clientX - r.left) / r.width, .04, .96);
    alvo.y = clamp((e.clientY - r.top) / r.height, .04, .96);
    manualAte = performance.now() + 3500;
    acordar();
  }
  visor.addEventListener('pointerdown', moverPara);
  visor.addEventListener('pointermove', e => { if (mmFino.matches || e.buttons) moverPara(e); });
  visor.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key];
    if (!d) return;
    e.preventDefault();
    alvo.x = clamp(alvo.x + d[0], .04, .96); alvo.y = clamp(alvo.y + d[1], .04, .96);
    manualAte = performance.now() + 3500; acordar();
  });
  trilho.forEach((b, i) => b.addEventListener('click', () => {
    const total = palco.offsetHeight - innerHeight;
    const p = i === 0 ? 0 : ini(i) + TRECHO * .55;
    scrollTo({ top: palco.offsetTop + p * total, behavior: reduz ? 'auto' : 'smooth' });
  }));

  /* ── partículas de luz (bokeh) ──────────────────────── */
  const bokeh = $('.bokeh'), luzes = [];
  for (let i = 0; i < 14; i++) {
    const d = [.3, .6, 1, 1.5][i % 4];
    const s = document.createElement('span');
    const tam = Math.round((d > 1.2 ? 120 : 28 + Math.random() * 60) * (mmCel.matches ? .7 : 1));
    s.style.cssText = `width:${tam}px;height:${tam}px;--c:${i % 3 ? 'rgb(247 99 37 / .55)' : 'rgb(255 244 230 / .5)'};--o:${(d > 1.2 ? .35 : .5 + Math.random() * .3).toFixed(2)}`;
    bokeh.appendChild(s);
    luzes.push({ el: s, d, x: Math.random(), y: Math.random(), f: Math.random() * 6.28, v: .00018 + Math.random() * .00022 });
  }
  let mouseX = 0, mouseY = 0;
  addEventListener('pointermove', e => { mouseX = e.clientX / innerWidth - .5; mouseY = e.clientY / innerHeight - .5; }, { passive: true });
  function desenharLuzes(agora, p) {
    const W = innerWidth, H = innerHeight;
    for (const l of luzes) {
      const x = (l.x * W + Math.sin(agora * l.v + l.f) * 60 * l.d - mouseX * 40 * l.d) % W;
      const y = l.y * H + Math.cos(agora * l.v * 1.3 + l.f) * 40 * l.d - p * 900 * l.d - mouseY * 30 * l.d;
      l.el.style.transform = `translate3d(${x.toFixed(1)}px,${(((y % H) + H) % H).toFixed(1)}px,0)`;
    }
  }

  /* ── faixa e laço único de animação ─────────────────── */
  const faixa = $('.faixa'), faixaTrilho = $('.faixa-trilho');
  let rodando = false;
  function quadro(agora) {
    const { visivel } = progresso();
    let p = 0;
    if (visivel) { p = atualizarPalco(agora); desenharFoco(); if (!reduz) desenharLuzes(agora, p); }
    const rf = faixa.getBoundingClientRect();
    if (rf.bottom > 0 && rf.top < innerHeight) faixaTrilho.style.setProperty('--fx2', (-(innerHeight - rf.top) * .45).toFixed(1) + 'px');
    // continua sozinho só enquanto o palco está na tela (o topo "se mexe sozinho"); senão para e espera a rolagem
    const assentado = Math.abs(alvo.r - foco.r) < .5 && Math.hypot(alvo.x - foco.x, alvo.y - foco.y) < .001;
    if (visivel && !document.hidden && (!reduz || !assentado)) requestAnimationFrame(quadro);
    else rodando = false;
  }
  function acordar() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }
  addEventListener('scroll', acordar, { passive: true });
  addEventListener('resize', () => { medirVisor(Math.max(cap, 0)); acordar(); });
  document.addEventListener('visibilitychange', acordar);
  trocarCap(0); acordar();

  // aviso de cookies: enquanto estiver aberto, o palco reserva o espaço dele (não cobre texto)
  function medirAviso() {
    const av = document.querySelector('.ck-aviso');
    const novo = av && !av.hidden && !mmDeitado.matches ? av.offsetHeight + 24 : 0; // deitado: aviso compacto à direita, sem empurrar
    if (novo === ckH) return;
    ckH = novo;
    document.documentElement.style.setProperty('--ck-h', ckH + 'px');
    medirVisor(Math.max(cap, 0)); acordar();
  }
  const vigia = new MutationObserver(medirAviso);
  vigia.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  addEventListener('load', () => setTimeout(() => { medirAviso(); vigia.disconnect(); const av = document.querySelector('.ck-aviso'); if (av) new MutationObserver(medirAviso).observe(av, { attributes: true, attributeFilter: ['hidden'] }); }, 1500));

  /* ── menu: marca a seção atual ──────────────────────── */
  const links = $$('.barra-nav a');
  const io = new IntersectionObserver(ents => ents.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['palco', 'album', 'clientes', 'orcamento'].forEach(id => io.observe(document.getElementById(id)));

  // pontos da linha do tempo acendem em sequência
  const lt = $('.linha-tempo');
  new IntersectionObserver((ents, o) => ents.forEach(e => {
    if (!e.isIntersecting) return;
    $$('.lt-ponto', lt).forEach((pt, k) => { pt.style.setProperty('--s', .3); setTimeout(() => pt.style.setProperty('--s', 1), reduz ? 0 : 120 + k * 180); });
    o.disconnect();
  }), { threshold: .6 }).observe(lt);

  /* ── álbum que vira página ───────────────────────────── */
  const F = 'assets/fotos/';
  const FOTOS = [
    ['aliancas', 'casamento', 'Alianças pousadas numa rosa lilás'],
    ['cerimonia', 'casamento', 'Noivos de mãos dadas no altar'],
    ['noiva', 'casamento', 'Noiva sorrindo de olhos fechados durante a festa'],
    ['abraco', 'casamento', 'Abraço apertado dos noivos na pista'],
    ['pajens', 'casamento', 'Noivos com as daminhas, o pajem e a avó'],
    ['pista', 'festas', 'Convidada com plumas brancas na pista de dança'],
    ['buque', 'festas', 'Noiva jogando o buquê para as convidadas'],
    ['risada', 'kids', 'Menina dando risada no brinquedo da festa'],
    ['bebe2', 'kids', 'Bebê acenando num ensaio de estúdio'],
    ['carinha', 'kids', 'Menina com as mãos no rosto, sorrindo'],
    ['bebe', 'kids', 'Bebê engatinhando no estúdio'],
    ['maeefilha', 'kids', 'Mãe e filha abraçadas na festa de aniversário'],
    ['familia', 'kids', 'Pai, mãe e filha na festa de aniversário'],
    ['bebe3', 'kids', 'Bebê sorrindo de lado no estúdio'],
    ['palco', 'palco', 'Cantor no palco com a banda'],
    ['show', 'palco', 'Cantor sob a luz amarela do show'],
    ['produto-01', 'produto', 'Tiara de pérolas e strass sobre veludo vermelho'],
    ['produto-02', 'produto', 'Pulseiras de pedras em foto de catálogo'],
    ['produto-15', 'produto', 'Sedã prata fotografado em estúdio'],
    ['produto-18', 'produto', 'Peça automotiva metálica sobre fundo azul'],
    ['produto-19', 'produto', 'Peça industrial de alumínio em detalhe'],
    ['produto-20', 'produto', 'Nebulizador com máscaras, foto de produto'],
    ['produto-17', 'produto', 'Ferramenta cromada sobre fundo claro'],
    ['produto-16', 'produto', 'Bandeja plástica transparente sobre fundo preto'],
    ['produto-14', 'produto', 'Banheiro com louças em foto de catálogo'],
    ['produto-22', 'produto', 'Inseto folha em foto macro na natureza'],
    ['produto-23', 'produto', 'Louva-a-deus verde num galho'],
    ['produto-24', 'produto', 'Filhotes de avestruz'],
  ];
  const NOMES = { casamento: 'Casamento', festas: 'Festas', kids: 'Kids e família', palco: 'Palco', produto: 'Produto e still', todos: 'Tudo' };
  const livro = $('#livro'), folha = $('.folha', livro);
  const pEsq = $('.pag-esq img', livro), pDir = $('.pag-dir img', livro);
  const fFrente = $('.folha-frente img', livro), fVerso = $('.folha-verso img', livro);
  const btVolta = $('#volta'), btVai = $('#vai'), llCat = $('.ll-cat'), llPag = $('.ll-pag');
  let lista = FOTOS, pos = 0, virando = false, albumVisto = false;
  const passo = () => (mmCel.matches ? 1 : 2);
  const src = f => F + f[0] + (mmCel.matches ? '-cel' : '') + '.webp?v=1';
  function pintar(img, f) {
    if (!f) { img.removeAttribute('src'); img.alt = ''; img.style.visibility = 'hidden'; return; }
    img.style.visibility = ''; img.alt = f[2]; img.src = src(f);
  }
  function legenda() {
    const n = lista.length, s = passo();
    const cat = lista[pos] ? lista[pos][1] : 'todos';
    llCat.textContent = NOMES[cat];
    llPag.innerHTML = s === 2 ? `páginas <b>${pos + 1}–${Math.min(pos + 2, n)}</b> de <b>${n}</b>` : `página <b>${pos + 1}</b> de <b>${n}</b>`;
    btVolta.disabled = pos === 0; btVai.disabled = pos + s >= n;
  }
  function mostrar() {
    if (!albumVisto) return;
    if (passo() === 2) { pintar(pEsq, lista[pos]); pintar(pDir, lista[pos + 1]); } else pintar(pDir, lista[pos]);
    legenda();
  }
  function virar(dir) {
    const s = passo(), novo = pos + dir * s;
    if (virando || novo < 0 || novo >= lista.length) return;
    if (reduz) { pos = novo; mostrar(); return; }
    virando = true;
    if (s === 2) {
      if (dir > 0) { pintar(fFrente, lista[pos + 1]); pintar(fVerso, lista[novo]); pintar(pDir, lista[novo + 1]); }
      else { pintar(fVerso, lista[pos]); pintar(fFrente, lista[novo + 1]); pintar(pEsq, lista[novo]); }
    } else {
      if (dir > 0) { pintar(fFrente, lista[pos]); pintar(fVerso, null); pintar(pDir, lista[novo]); }
      else { pintar(fVerso, null); pintar(fFrente, lista[novo]); }
    }
    folha.className = 'folha ' + (dir > 0 ? 'vira' : 'volta');
    folha.addEventListener('animationend', () => { pos = novo; folha.className = 'folha'; virando = false; mostrar(); }, { once: true });
    legendaPrevia(novo);
  }
  function legendaPrevia(novo) { const p = pos; pos = novo; legenda(); pos = p; }
  btVai.addEventListener('click', () => virar(1));
  btVolta.addEventListener('click', () => virar(-1));
  livro.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); virar(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); virar(-1); } });
  let toqueX = null;
  livro.addEventListener('pointerdown', e => { toqueX = e.clientX; });
  livro.addEventListener('pointerup', e => {
    if (toqueX === null) return;
    const dx = e.clientX - toqueX; toqueX = null;
    if (Math.abs(dx) > 40) virar(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 6) { const r = livro.getBoundingClientRect(); virar(e.clientX > r.left + r.width / 2 ? 1 : -1); }
  });
  $$('.filtro').forEach(b => b.addEventListener('click', () => {
    $$('.filtro').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    lista = b.dataset.cat === 'todos' ? FOTOS : FOTOS.filter(f => f[1] === b.dataset.cat);
    pos = 0; mostrar();
  }));
  mmCel.addEventListener('change', () => { pos -= pos % passo(); mostrar(); });
  new IntersectionObserver((ents, o) => { if (ents[0].isIntersecting) { albumVisto = true; mostrar(); o.disconnect(); } }, { rootMargin: '600px 0px' }).observe(livro);
  legenda();

  /* ── montador do pedido → WhatsApp ───────────────────── */
  const form = $('#montador'), erroTipo = $('#erro-tipo'), campoData = $('#campo-data');
  const hoje = new Date(); campoData.min = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const fmtData = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
  const dataBR = v => v ? fmtData.format(new Date(v + 'T00:00:00Z')) : '';
  const juntar = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  function ler() {
    const d = new FormData(form);
    return { tipo: d.get('tipo') || '', itens: d.getAll('itens'), data: dataBR(d.get('data')), cidade: (d.get('cidade') || '').trim(), nome: (d.get('nome') || '').trim() };
  }
  function resumo() {
    const v = ler();
    const set = (k, txt, vazio) => { const dd = $(`[data-r="${k}"]`); dd.textContent = txt || vazio; dd.classList.toggle('vazio', !txt); };
    set('tipo', v.tipo, 'escolha ao lado'); set('itens', juntar(v.itens), 'escolha ao lado');
    set('data', v.data, 'a combinar'); set('cidade', v.cidade, 'a combinar');
    if (v.tipo) erroTipo.hidden = true;
  }
  form.addEventListener('input', resumo); form.addEventListener('change', resumo);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = ler();
    if (!v.tipo) { erroTipo.hidden = false; form.querySelector('input[name="tipo"]').focus(); return; }
    const linhas = ['Olá, Valdir! Vim pelo site da Ponto de Vista e quero um orçamento.', '', `• Trabalho: ${v.tipo}`];
    if (v.itens.length) linhas.push(`• Preciso de: ${juntar(v.itens)}`);
    linhas.push(`• Data: ${v.data || 'ainda vou definir'}`);
    if (v.cidade) linhas.push(`• Cidade: ${v.cidade}`);
    if (v.nome) linhas.push('', `Meu nome é ${v.nome}.`);
    open(`https://wa.me/${ZAP}?text=${encodeURIComponent(linhas.join('\n'))}`, '_blank', 'noopener');
  });
  resumo();
})();
