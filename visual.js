// Visual: cortes, barba, maquiagem, unhas, cores, roupas e sugestões de outfit da Lucia e do Jason (dados em visual.json).
(() => {
  const $ = (s) => document.querySelector(s);
  const P = 'gta6:' + location.pathname.replace(/[^/]*$/, '') + ':visual';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const din = (n) => '$' + n.toLocaleString('pt-BR');
  let V = null, voltar = null, detalhe = null, lista = [], mostrados = 0, olho = null;
  let est = { w: 'L', t: 'looks', g: '', q: '', loja: '' };
  try { const s = JSON.parse(localStorage.getItem(P)); if (s) { est.w = s.w === 'J' ? 'J' : 'L'; est.t = s.t || 'looks'; } } catch { /* sem armazenamento */ }
  const guardar = () => { try { localStorage.setItem(P, JSON.stringify({ w: est.w, t: est.t })); } catch { /* sem armazenamento */ } };

  const ABAS = { L: [['looks', 'Outfits'], ['cabelo', 'Cabelo'], ['roupa', 'Roupas'], ['make', 'Maquiagem'], ['unha', 'Unhas'], ['cor', 'Cores']], J: [['looks', 'Outfits'], ['cabelo', 'Cabelo'], ['barba', 'Barba'], ['roupa', 'Roupas'], ['cor', 'Cores']] };
  const SELO = { revista: 'Revista', pacote: 'Pacote Vintage', padrao: 'Todo salão', desenho: 'Desenhado', guarda: 'Guarda-roupa' };
  const img = (f) => `<img src="${esc(V.base + f)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="495" height="660">`;
  const preco = (it) => {
    const ps = it.v.map((v) => v[1]).filter(Boolean);
    if (!ps.length) return it.s === 'pacote' ? 'Grátis no pacote' : it.s === 'guarda' ? 'Não se compra' : 'Preço não informado';
    const a = Math.min(...ps), b = Math.max(...ps);
    return a === b ? din(a) : `${din(a)} a ${din(b)}`;
  };
  const nomeLoja = (p) => V.lojas[p].n || p;
  const ondeTxt = (it) => (it.s === 'padrao' || it.s === 'pacote' ? 'Qualquer salão' : it.s === 'revista' ? 'Escaneie a revista' : it.s === 'guarda' ? 'Guarda-roupa' : it.s === 'semloja' ? 'Loja não identificada' : it.l.length ? nomeLoja(it.l[0]) + (it.l.length > 1 ? ` +${it.l.length - 1}` : '') : 'Local não informado');

  async function carregar() {
    if (V) return;
    const r = await fetch('visual.json?v=52', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status);
    V = await r.json();
    V.itens.forEach((it) => { it.b = norm([it.n, it.pt || '', it.g, it.v.map((v) => v[0]).join(' '), it.l.map(nomeLoja).join(' ')].join(' ')); });
  }

  // ---------- lista ----------
  const doQuem = (it) => it.w === est.w || !it.w;
  const cartaoItem = (it) => `<button class="v-item" data-i="${it.i}"><span class="v-foto">${it.f.length ? img(it.f[0]) : '<small>sem foto</small>'}${SELO[it.s] ? `<em>${SELO[it.s]}</em>` : ''}</span>
    <b>${esc(it.n)}</b>${it.pt ? `<span class="v-pt">${esc(it.pt)}</span>` : ''}<span class="v-preco">${preco(it)}</span><span class="v-onde">${esc(ondeTxt(it))}</span></button>`;

  function pintar() {
    $('#visual-quem').innerHTML = [['L', 'Lucia'], ['J', 'Jason']].map(([k, n]) => `<button role="tab" class="sal-aba${est.w === k ? ' ativa' : ''}" aria-selected="${est.w === k}" data-w="${k}">${n}</button>`).join('');
    if (!ABAS[est.w].some((a) => a[0] === est.t)) est.t = 'looks';
    $('#visual-abas').innerHTML = ABAS[est.w].map(([k, n]) => `<button role="tab" class="g-aba" aria-selected="${est.t === k}" data-t="${k}">${n}</button>`).join('');
    const at = $('#visual-abas [aria-selected="true"]'); if (at) at.scrollIntoView({ block: 'nearest', inline: 'center' });
    guardar();
    const c = $('#visual-corpo');
    c.scrollTop = 0;
    if (est.t === 'looks') { pintarLooks(c); return; }
    const base = V.itens.filter((it) => it.t === est.t && doQuem(it));
    const grupos = [...new Set(base.map((it) => it.g))].map((g) => [g, base.filter((it) => it.g === g).length]).sort((a, b) => b[1] - a[1]);
    const usadas = new Set(); base.forEach((it) => { if (it.s !== 'padrao' && it.s !== 'revista' && it.s !== 'pacote') it.l.forEach((p) => usadas.add(p)); });
    const lojas = [...usadas].filter((p) => V.lojas[p].ids.length).sort((a, b) => nomeLoja(a).localeCompare(nomeLoja(b)));
    if (est.loja && !lojas.includes(est.loja)) est.loja = '';
    c.innerHTML = `<div class="v-filtros">
        <input type="search" id="v-q" class="campo-txt" placeholder="Nome, cor…" aria-label="Buscar no visual" value="${esc(est.q)}">
        <select id="v-loja" class="campo-txt" aria-label="Loja"><option value="">${est.t === 'roupa' ? 'Todas as lojas' : 'Todos os salões'}</option>${lojas.map((p) => `<option value="${esc(p)}"${p === est.loja ? ' selected' : ''}>${esc(nomeLoja(p))}</option>`).join('')}</select>
      </div>
      ${grupos.length > 1 ? `<div class="v-chips">${[['', base.length], ...grupos].map(([g, n]) => `<button class="chip${est.g === g ? ' v-on' : ''}" aria-pressed="${est.g === g}" data-g="${esc(g)}">${g ? esc(g) : 'Tudo'} <small>${n}</small></button>`).join('')}</div>` : ''}
      <p class="v-conta" id="v-conta" role="status"></p><div class="v-grade" id="v-grade"></div><div id="v-fim"></div>${rodape()}`;
    filtrar();
  }
  const rodape = () => `<p class="g-credito">Lista de ${esc(V.data)}, juntada de vídeos e guias da comunidade (NiaMeowDB, KeenGamer, games.gg, SPACE4GAMES, RankedBoost e outros). Alguns preços podem ter sido vistos com GTA+, que dá 10% de desconto. Nas peças em que a fonte não diz se são da Lucia ou do Jason, o app mostra nos dois.</p>`;
  function filtrar() {
    const ts = norm(est.q).split(/\s+/).filter(Boolean);
    lista = V.itens.filter((it) => it.t === est.t && doQuem(it) && (!est.g || it.g === est.g) && (!est.loja || (it.l.includes(est.loja) && it.s !== 'padrao' && it.s !== 'revista' && it.s !== 'pacote')) && ts.every((x) => it.b.includes(x)));
    $('#v-conta').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'opção' : 'opções'}` : 'Nada com esse filtro. Tente outra palavra ou limpe a loja.';
    $('#v-grade').innerHTML = ''; mostrados = 0; mais();
    if (olho) olho.disconnect();
    olho = new IntersectionObserver((e) => { if (e[0].isIntersecting) mais(); }, { root: $('#visual-corpo'), rootMargin: '600px' });
    olho.observe($('#v-fim'));
  }
  function mais() {
    if (mostrados >= lista.length) return;
    $('#v-grade').insertAdjacentHTML('beforeend', lista.slice(mostrados, mostrados + 40).map(cartaoItem).join(''));
    mostrados += 40;
  }
  function pintarLooks(c) {
    const conj = V.itens.filter((it) => it.g === 'Conjuntos' && it.w === est.w);
    c.innerHTML = `<p class="v-intro">Toque numa peça ou no corte para ver onde fica.</p>${V.looks.filter((l) => l.w === est.w).map((l) => {
      const ps = l.p.map(([i, k]) => ({ it: V.itens[i], k })), tot = ps.reduce((s, { it, k }) => s + ((it.v[k] && it.v[k][1]) || 0), 0);
      return `<section class="v-look"><header><h3>${esc(l.n)}</h3><span class="v-preco">${din(tot)}</span></header><p>${esc(l.d)}</p>
        <div class="v-pecas">${ps.map(({ it, k }) => { const v = it.v[k] || ['', 0]; return `<button data-i="${it.i}" data-k="${k}"><span class="v-foto">${it.f.length ? img(it.f[0]) : '<small>sem foto</small>'}</span><b>${esc(it.n)}</b>${v[0] ? `<span class="v-pt">${esc(v[0])}</span>` : it.pt ? `<span class="v-pt">${esc(it.pt)}</span>` : ''}<span class="v-preco">${v[1] ? din(v[1]) : preco(it)}</span><span class="v-onde">${esc(ondeTxt(it))}</span></button>`; }).join('')}</div></section>`;
    }).join('')}<h3 class="g-secao">Conjuntos prontos das lojas</h3><p class="v-intro">Vendidos juntos, no manequim da loja.</p><div class="v-grade">${conj.map(cartaoItem).join('')}</div><p class="v-intro">A foto mostra a peça, às vezes em outra cor. Os outfits são sugestões montadas com peças da lista.</p>${rodape()}`;
  }

  // ---------- detalhe ----------
  function linhasOnde(ps, itemUE) {
    return ps.flatMap((p) => V.lojas[p].ids.map((id) => {
      const l = window.MAPA && window.MAPA.local(id);
      return `<button class="v-ir" data-ir="${id}"><span><b>${esc(nomeLoja(p))}</b><small>${esc(l && l.bairro ? l.bairro : '')}${V.lojas[p].ue ? ' · só com Ultimate Edition' : ''}</small></span><i>Ver no mapa</i></button>`;
    })).join('');
  }
  function abrirDetalhe(i, k) {
    const it = V.itens[i]; if (!it) return;
    const d = $('#visual-detalhe'); detalhe = it;
    const verbo = it.t === 'roupa' ? 'Onde comprar' : it.t === 'cabelo' ? 'Onde cortar' : 'Onde fazer';
    let onde = '';
    if (it.m) onde = `<h4>1. Escaneie a revista</h4><p>Abra o WAiNK perto dela para liberar o visual.</p>${(() => { const l = window.MAPA && window.MAPA.local(it.m); return `<button class="v-ir" data-ir="${it.m}"><span><b>${esc(l ? l.t : 'Revista')}</b><small>${esc(l ? l.bairro : '')}</small></span><i>Ver no mapa</i></button>`; })()}<h4>2. Vá a qualquer salão</h4>${linhasOnde(it.l)}`;
    else if (it.s === 'guarda') onde = `<h4>${verbo}</h4><p>Já vem no guarda-roupa ou é ganha na história ou em pacote. Não achei loja que venda.</p>`;
    else if (it.s === 'semloja') onde = `<h4>${verbo}</h4><p>A fonte não mostrou em que loja essa peça foi vista.</p>`;
    else onde = `<h4>${verbo}</h4>${it.s === 'padrao' ? '<p>Todo salão tem. Escolha o mais perto:</p>' : it.s === 'pacote' ? '<p>De graça para quem tem o Pacote Vintage Vice City, em qualquer salão:</p>' : ''}${linhasOnde(it.l) || '<p>A fonte não diz o local exato.</p>'}`;
    if (it.l1) onde += `<h4>Só um guia cita, não confirmado</h4>${linhasOnde(it.l1)}`;
    const cores = it.v.filter((v) => v[0] || v[1]);
    d.innerHTML = `<div class="v-det-topo"><button class="chip" id="v-volta">‹ Voltar</button></div>
      ${it.f.length ? `<div class="v-det-fotos">${it.f.map(img).join('')}</div>` : ''}
      <h3 class="v-det-nome">${esc(it.n)}</h3>${it.pt ? `<p class="v-det-pt">${esc(it.pt)}</p>` : ''}
      <p class="v-det-preco">${preco(it)}</p>
      ${!it.w && it.t === 'roupa' ? '<p class="v-pt">A fonte não diz se é peça da Lucia ou do Jason.</p>' : ''}
      ${cores.length > 1 || (cores[0] && cores[0][0]) ? `<ul class="v-cores">${it.v.map((v, n) => `<li${n === k ? ' class="v-esta"' : ''}><span>${esc(v[0] || 'Padrão')}</span><b>${v[1] ? din(v[1]) : 'não informado'}</b></li>`).join('')}</ul>` : ''}
      <div class="v-onde-lista">${onde}</div>`;
    d.hidden = false; d.scrollTop = 0; $('#v-volta').focus();
  }
  function fecharDetalhe() { $('#visual-detalhe').hidden = true; detalhe = null; }

  // ---------- abrir e fechar ----------
  // op.ponto: id de um salão ou loja do mapa (abre já filtrado)
  async function abrir(op = {}) {
    voltar = document.activeElement;
    $('#visual').hidden = false; document.body.classList.add('guia-aberto'); fecharDetalhe();
    try { await carregar(); } catch (e) { console.error(e); $('#visual-corpo').innerHTML = '<p class="v-intro">Não deu para carregar. Confira a internet e tente de novo.</p>'; return; }
    if (op.ponto) {
      const p = Object.keys(V.lojas).find((x) => V.lojas[x].ids.includes(op.ponto));
      const tem = (w, t) => V.itens.some((it) => (it.w === w || !it.w) && it.t === t && it.l.includes(p) && it.s !== 'padrao' && it.s !== 'revista' && it.s !== 'pacote');
      est.loja = p || ''; est.g = ''; est.q = ''; est.t = V.itens.some((it) => it.t === 'roupa' && it.l.includes(p)) ? 'roupa' : 'cabelo';
      if (op.quem) est.w = op.quem;
      if (!tem(est.w, est.t)) est.w = est.w === 'L' ? 'J' : 'L';
    }
    pintar();
    $('#visual-fechar').focus();
  }
  function fechar() { $('#visual').hidden = true; document.body.classList.remove('guia-aberto'); if (voltar && voltar.focus) voltar.focus(); }
  function ligar() {
    $('#btn-abrir-visual').addEventListener('click', () => abrir());
    $('#visual-fechar').addEventListener('click', fechar);
    $('#visual').addEventListener('click', (e) => {
      const t = e.target, b = (s) => t.closest(s);
      let x;
      if (b('#v-volta')) { fecharDetalhe(); return; }
      if ((x = b('[data-ir]'))) { fechar(); if (window.MAPA) window.MAPA.abrir(+x.dataset.ir, est.w); return; }
      if ((x = b('[data-i]'))) { abrirDetalhe(+x.dataset.i, x.dataset.k === undefined ? -1 : +x.dataset.k); return; }
      if (!V) return;
      if ((x = b('[data-w]'))) { est.w = x.dataset.w; est.g = ''; fecharDetalhe(); pintar(); return; }
      if ((x = b('[data-t]'))) { est.t = x.dataset.t; est.g = ''; est.q = ''; est.loja = ''; fecharDetalhe(); pintar(); return; }
      if ((x = b('[data-g]'))) { est.g = x.dataset.g; document.querySelectorAll('.v-chips .chip').forEach((c) => { const s = c.dataset.g === est.g; c.classList.toggle('v-on', s); c.setAttribute('aria-pressed', String(s)); }); filtrar(); }
    });
    let tq;
    $('#visual').addEventListener('input', (e) => { if (e.target.id === 'v-q') { est.q = e.target.value; clearTimeout(tq); tq = setTimeout(filtrar, 180); } });
    $('#visual').addEventListener('change', (e) => { if (e.target.id === 'v-loja') { est.loja = e.target.value; filtrar(); } });
    // foto que não carregou: mostra o aviso no lugar do ícone quebrado
    $('#visual').addEventListener('error', (e) => { if (e.target.tagName === 'IMG') { const s = document.createElement('small'); s.textContent = 'foto não carregou'; e.target.replaceWith(s); } }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#visual').hidden) { e.stopImmediatePropagation(); if (detalhe) fecharDetalhe(); else fechar(); } }, true);
  }
  window.VISUAL = { abrir };
  ligar();
})();
