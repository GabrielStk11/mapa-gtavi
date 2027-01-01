'use strict';
(() => {
  const TILES = 'https://tiles.mapgenie.io/games/';
  // o progresso fica guardado no aparelho, numa chave com o endereço do mapa
  const P = 'gta6:' + location.pathname.replace(/[^/]*$/, '') + ':';
  // o mapa mudou de endereço: traz o progresso salvo no endereço antigo (uma vez só)
  try {
    if (localStorage.getItem(P + 'feitos') === null) {
      const velha = Object.keys(localStorage).find((k) => /^gta6:.+:feitos$/.test(k) && k !== P + 'feitos');
      if (velha) {
        const pre = velha.slice(0, -'feitos'.length);
        Object.keys(localStorage).filter((k) => k.startsWith(pre)).forEach((k) => localStorage.setItem(P + k.slice(pre.length), localStorage.getItem(k)));
      }
    }
  } catch (e) { /* sem acesso ao armazenamento */ }
  const CHAVE_FEITOS = P + 'feitos';
  const CHAVE_OCULTAS = P + 'ocultas';
  const CHAVE_MODO = P + 'modo';
  const CHAVE_ESC_FEITOS = P + 'esconder-feitos';
  const OCULTAS_PADRAO = [];
  const CHAVE_FECHADAS = P + 'secoes-fechadas';
  const CHAVE_SO = P + 'so'; // modo "só esta categoria": {c, antes: [ocultas de antes]}
  const CHAVE_VISTA = P + 'vista-progresso';
  const SPRITE = new Image();
  SPRITE.src = 'icones/mapa.png';

  const $ = (s) => document.querySelector(s);
  const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v === null ? padrao : JSON.parse(v); } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { aviso('Não deu para salvar neste aparelho.'); } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  let D, mapa, camada, grupoPontos, selecao, atual = null;
  const porId = new Map(), catPorId = new Map(), grupoPorId = new Map(), secaoPorId = new Map();
  const locaisPorCat = new Map();
  let fechadas = new Set(ler(CHAVE_FECHADAS, []));
  const conta = (c) => secaoPorId.get(grupoPorId.get(c.g).s).conta; // categoria que vale progresso
  const marcavel = () => true; // qualquer ponto dá para marcar; só Coleções e Atividades contam no progresso
  let feitos = new Set(ler(CHAVE_FEITOS, []));
  let ocultas = null; // Set de ids de categoria
  let esconderFeitos = ler(CHAVE_ESC_FEITOS, false);
  let modo = ler(CHAVE_MODO, 'Day');
  let so = ler(CHAVE_SO, null), soPendente = 0;
  let destaque = 0; // ponto aberto pelo guia, pela busca ou por link: aparece no mapa mesmo com outro filtro ligado
  let vista = ler(CHAVE_VISTA, 'tipo');
  // coisas só suas: notas {id: texto}, favoritos [ids], marcadores [{id, lat, lng, t, n}], filtros salvos [{n, o, f}]
  const CHAVE_NOTAS = P + 'notas', CHAVE_FAVS = P + 'favoritos', CHAVE_PINOS = P + 'marcadores', CHAVE_FILTROS = P + 'filtros-salvos', CHAVE_VER_PINOS = P + 'ver-marcadores';
  let notas = ler(CHAVE_NOTAS, {}), favs = new Set(ler(CHAVE_FAVS, [])), pinos = ler(CHAVE_PINOS, []), filtrosSalvos = ler(CHAVE_FILTROS, []);
  let verPinos = ler(CHAVE_VER_PINOS, true), pinoAtual = null, camadaPinos = null;
  // novidades: ids que apareceram desde a última abertura; bairros: contorno aproximado de cada bairro
  const CHAVE_VISTOS = P + 'ids-vistos', CHAVE_NOVOS = P + 'novidades', CHAVE_BAIRROS = P + 'ver-bairros';
  let novos = new Set(ler(CHAVE_NOVOS, [])), verBairros = ler(CHAVE_BAIRROS, false), camadaBairros = null, rotulosBairros = null, contornos = null, bairroSel = null;

  // marcador: ícone do MapGenie desenhado no canvas; feito = apagado + selo verde com check
  const Ponto = L.CircleMarker.extend({
    _updatePath() {
      if (!SPRITE.complete || !SPRITE.naturalWidth) return;
      const ctx = this._renderer._ctx, p = this._point, r = this._radius, o = this.options;
      const t = D.icones.mapa, n = D.icones.colunas;
      ctx.globalAlpha = o.feito ? .45 : 1;
      if (o.cor) { ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.25, 0, Math.PI * 2); ctx.fillStyle = o.cor; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); } ctx.drawImage(SPRITE, (o.ic % n) * t, Math.floor(o.ic / n) * t, t, t, p.x - r, p.y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
      if (o.fav) estrela(ctx, p.x - r * .7, p.y - r * .7, Math.max(4.5, r * .5));
      if (o.nota) { ctx.beginPath(); ctx.arc(p.x + r * .72, p.y - r * .72, Math.max(3, r * .3), 0, Math.PI * 2); ctx.fillStyle = '#5AB8FF'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0E1430'; ctx.stroke(); }
      if (o.novo && !o.feito) { ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#FF3E8A'; ctx.stroke(); }
      if (o.alvo) { ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.3, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = '#FFC83D'; ctx.stroke(); }
      if (o.feito) {
        const br = Math.max(4, r * .48), bx = p.x + r * .62, by = p.y + r * .62;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = '#2BC48A'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#0E1430'; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - br * .5, by); ctx.lineTo(bx - br * .12, by + br * .4); ctx.lineTo(bx + br * .52, by - br * .38);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, br * .32); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }
  });

  function estrela(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
    ctx.closePath(); ctx.fillStyle = '#FFC83D'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0E1430'; ctx.stroke();
  }

  const Camada = L.TileLayer.extend({
    getTileUrl(c) {
      return TILES + this.options.padrao.replace('{z}', c.z).replace('{x}', c.x).replace('{y}', c.y);
    }
  });

  function raio() {
    const z = mapa.getZoom();
    return z <= 8.5 ? 7 : z <= 9.5 ? 9 : z <= 10.5 ? 11 : z <= 11.5 ? 13 : 15;
  }

  function estilo(l) {
    return { radius: raio() * (l.id === destaque ? 1.35 : 1), alvo: l.id === destaque, ic: l.ic || catPorId.get(l.c).ic, cor: l.cor, feito: marcavel(l) && feitos.has(l.id), fav: favs.has(l.id), nota: !!notas[l.id], novo: novos.has(l.id), weight: 0, bubblingMouseEvents: false };
  }

  // ícone da lista (folha icones/lista.png)
  function ico(c, l) {
    const n = D.icones.colunas, k = (l && l.ic) || c.ic;
    return `<span class="ico" aria-hidden="true" style="--ix:${k % n};--iy:${Math.floor(k / n)}"></span>`;
  }

  // ---------- dados ----------
  async function iniciar() {
    const r = await fetch('dados.json');
    D = await r.json(); try { const x = await (await fetch('extras.json', { cache: 'no-cache' })).json(); D.metas = x.metas; D.cem = x.cem || []; if (x.remover) { const rm = new Set(x.remover); D.locais = D.locais.filter((l) => !rm.has(l.id)); } if (x.grupos) D.grupos.push(...x.grupos); D.categorias.push(...x.categorias); D.locais.push(...x.locais); if (x.grupoDe) D.categorias.forEach((c) => { if (x.grupoDe[c.id]) c.g = x.grupoDe[c.id]; }); if (x.editar) D.locais.forEach((l) => { if (x.editar[l.id]) Object.assign(l, x.editar[l.id]); }); if (x.fuDe) D.locais.forEach((l) => { if (x.fuDe[l.id] && !l.f) l.fu = x.fuDe[l.id]; }); if (x.seqDe) D.locais.forEach((l) => { const q = x.seqDe[l.id]; if (q) { l.seq = q; if (l.c === 91128 || l.c === 92302) l.ic = 108; } }); if (x.corDe) { D.locais.forEach((l) => { if (x.corDe[l.id]) l.cor = x.corDe[l.id]; }); D.locais.sort((a, b) => (a.cor ? 1 : 0) - (b.cor ? 1 : 0)); } } catch (e) { /* sem extras */ }
    D.secoes.forEach((s) => secaoPorId.set(s.id, s));
    D.grupos.forEach((g) => grupoPorId.set(g.id, g));
    document.documentElement.style.setProperty('--ic-cols', D.icones.colunas);
    D.categorias.forEach((c) => { catPorId.set(c.id, c); locaisPorCat.set(c.id, []); });
    D.locais.forEach((l) => { porId.set(l.id, l); locaisPorCat.get(l.c).push(l); l._busca = norm(l.t + (l.tg ? ' ' + l.tg : '') + (l.cod ? ' codigo ' + l.cod : '')); });
    const salvas = ler(CHAVE_OCULTAS, null);
    ocultas = new Set(salvas || D.categorias.filter((c) => OCULTAS_PADRAO.includes(c.en)).map((c) => c.id));
    // id que não está nos dados (ponto tirado numa atualização) fica guardado: se ele voltar, volta marcado
    feitos = new Set([...feitos].filter(guardar));
    // progresso que o Claude atualiza no repositório (progresso.json): entra uma vez por versão; depois dá para desmarcar no aparelho
    try {
      const pr = await (await fetch('progresso.json', { cache: 'no-cache' })).json();
      if (pr && pr.versao > ler(P + 'progresso-versao', 0)) {
        (pr.feitos || []).forEach((id) => feitos.add(id));
        (pr.desfeitos || []).forEach((id) => feitos.delete(id));
        // categorias que o Claude deixou visíveis nessa atualização (sai do modo "só esta categoria")
        if (pr.mostrar && pr.mostrar.length) { pr.mostrar.forEach((c) => ocultas.delete(c)); gravar(CHAVE_OCULTAS, [...ocultas]); so = null; gravar(CHAVE_SO, null); }
        // contador dos 100%: nunca abaixa o que já estava
        if (pr.cem) { const c = ler(P + 'cem', {}); Object.entries(pr.cem).forEach(([k, v]) => { c[k] = Math.max(c[k] || 0, v); }); gravar(P + 'cem', c); }
        // itens marcados do guia (troféus): mesma chave que o guia.js usa
        // apaga marcações erradas do guia uma vez só: { ate: versão, pre: 'trofeus:' }
        if (pr.zerar && ler(P + 'progresso-versao', 0) < pr.zerar.ate) gravar(P + 'guia-feitos', ler(P + 'guia-feitos', []).filter((k) => !k.startsWith(pr.zerar.pre)));
        if (pr.marcados && pr.marcados.length) gravar(P + 'guia-feitos', [...new Set([...ler(P + 'guia-feitos', []), ...pr.marcados])]);
        if (pr.so && catPorId.has(pr.so)) soPendente = pr.so; // abre mostrando só esta categoria
        gravar(CHAVE_FEITOS, [...feitos]);
        gravar(P + 'progresso-versao', pr.versao);
      }
    } catch (e) { /* sem progresso.json */ }

    conferirNovidades();
    montarMapa();
    if (verBairros) desenharBairros();
    if (so && !so.cem && !so.cats && !catPorId.has(so.c)) so = null;
    montarFiltros();
    pintarSo();
    atualizarProgresso();
    ligarEventos();
    pintarMeus();
    if (novos.size && ler(CHAVE_NOVOS + '-aviso', 0) !== novos.size) { gravar(CHAVE_NOVOS + '-aviso', novos.size); setTimeout(() => aviso(`${novos.size} ponto${novos.size > 1 ? 's novos' : ' novo'} no mapa (aro rosa). Veja na aba Meus.`), 900); }
    carregarRotas().then(() => { retomarRota(); if (!soDoHash() && soPendente) verSo(soPendente); });
    window.MAPA_PRONTO = true; window.dispatchEvent(new Event('mapa-pronto'));
    pintarSync();
    if (!syncDoHash() && !importarDeTexto(location.hash)) abrirDoHash();
    if (sync) sincronizar();
    document.addEventListener('visibilitychange', () => {
      if (!sync) return;
      if (document.visibilityState === 'visible') agendarSync(300);
      else if (tSync) { clearTimeout(tSync); sincronizar(); }
    });
    // login com Google desligado: usava o Firebase de outra pessoa
  }

  // ---------- nuvem (Firebase): mesmo progresso em todos os aparelhos logados na mesma conta Google ----------
  // a chave abaixo é pública por natureza (identifica o projeto); quem protege os dados são as regras do Firestore
  const FB = {
    apiKey: 'AIzaSyB8-Y6EUNe7f3-v5BF5RhhE3250X87ZyZ4',
    authDomain: 'mapa-leonida-32340.firebaseapp.com',
    projectId: 'mapa-leonida-32340',
    appId: '1:429313019859:web:4e04d0bf07b3159b63e926',
  };
  const FB_V = '10.12.2';
  const PASTA = (location.pathname.replace(/[^/]*$/, '').split('/').filter(Boolean).pop() || 'raiz').replace(/[^\w-]/g, '');
  const CHAVE_UID = P + 'nuvem-uid'; // conta que já juntou o progresso deste aparelho
  let fbAuth = null, docNuvem = null, pararNuvem = null, tNuvem;

  // marcação que vale guardar: de ponto marcável ou de ponto que não existe mais nos dados
  function guardar(id) { return !porId.has(id) || marcavel(porId.get(id)); }

  function salvarFeitos(semSync) {
    gravar(CHAVE_FEITOS, [...feitos]);
    if (semSync !== true) agendarSync();
    if (!docNuvem) return;
    clearTimeout(tNuvem);
    tNuvem = setTimeout(() => {
      docNuvem.set({ feitos: [...feitos], em: Date.now() }).catch(() => {});
    }, 800);
  }

  function carregarScript(src) {
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
  }

  function pintarConta(user, estado) {
    const b = $('#btn-nuvem'), t = $('#nuvem-status');
    if (!b) return;
    if (estado === 'off') {
      b.textContent = 'Entrar com Google';
      b.disabled = true;
      t.textContent = 'Sem internet agora. Seu progresso continua salvo neste aparelho.';
      return;
    }
    b.disabled = false;
    if (user) {
      b.textContent = 'Sair da conta';
      b.classList.add('btn-2');
      t.textContent = `Sincronizando com ${user.email || 'sua conta Google'}. O que marcar aqui aparece nos outros aparelhos.`;
    } else {
      b.textContent = 'Entrar com Google';
      b.classList.remove('btn-2');
      t.textContent = 'Entre com a mesma conta Google no celular e no PC para o progresso aparecer nos dois sozinho.';
    }
  }

  async function iniciarNuvem() {
    try {
      const base = `https://www.gstatic.com/firebasejs/${FB_V}/`;
      await carregarScript(base + 'firebase-app-compat.js');
      await Promise.all([carregarScript(base + 'firebase-auth-compat.js'), carregarScript(base + 'firebase-firestore-compat.js')]);
    } catch {
      pintarConta(null, 'off');
      return;
    }
    firebase.initializeApp(FB);
    fbAuth = firebase.auth();
    const db = firebase.firestore();
    try { await db.enablePersistence({ synchronizeTabs: true }); } catch { /* sem cache offline neste navegador */ }
    fbAuth.getRedirectResult().catch(() => {});
    fbAuth.onAuthStateChanged((user) => {
      if (pararNuvem) { pararNuvem(); pararNuvem = null; }
      docNuvem = null;
      pintarConta(user);
      if (user) ligarNuvem(db, user);
    });
  }

  async function ligarNuvem(db, user) {
    const ref = db.collection('users').doc(user.uid).collection('mapas').doc(PASTA);
    // 1ª vez desta conta neste aparelho: junta o que já estava marcado aqui com o que está na nuvem
    if (ler(CHAVE_UID, null) !== user.uid) {
      try {
        const snap = await ref.get();
        const daNuvem = (snap.exists && snap.data().feitos) || [];
        const antes = feitos.size;
        daNuvem.forEach((id) => { if (guardar(id)) feitos.add(id); });
        docNuvem = ref;
        gravar(CHAVE_UID, user.uid);
        await ref.set({ feitos: [...feitos], em: Date.now() });
        gravar(CHAVE_FEITOS, [...feitos]);
        aplicarTudo();
        const novos = feitos.size - antes;
        aviso(novos ? `Conta ligada: ${novos} marcaç${novos > 1 ? 'ões vieram' : 'ão veio'} da nuvem.` : 'Conta ligada. Seu progresso está salvo na nuvem.');
      } catch {
        aviso('Não deu para ligar a conta agora. Tente de novo com internet.');
        return;
      }
    }
    docNuvem = ref;
    // depois disso a nuvem manda: o que mudar em outro aparelho (marcar ou desmarcar) chega aqui
    pararNuvem = ref.onSnapshot((snap) => {
      if (!snap.exists || snap.metadata.hasPendingWrites) return;
      const lista = (snap.data().feitos || []).filter(guardar);
      const igual = lista.length === feitos.size && lista.every((id) => feitos.has(id));
      if (igual) return;
      feitos = new Set(lista);
      gravar(CHAVE_FEITOS, [...feitos]);
      aplicarTudo();
    }, () => {});
  }

  async function botaoNuvem() {
    if (!fbAuth) return;
    if (fbAuth.currentUser) {
      if (!confirm('Sair da conta? O progresso continua neste aparelho, mas para de sincronizar.')) return;
      await fbAuth.signOut();
      localStorage.removeItem(CHAVE_UID);
      aviso('Você saiu da conta.');
      return;
    }
    const prov = new firebase.auth.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    try {
      await fbAuth.signInWithPopup(prov);
    } catch (e) {
      const c = e && e.code;
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
      // app instalado no iPhone às vezes bloqueia a janelinha: entra pela página inteira
      try { await fbAuth.signInWithRedirect(prov); } catch { aviso('Não deu para entrar agora. Tente de novo.'); }
    }
  }

  function montarMapa() {
    const limites = L.latLngBounds([0, -1.40625], [1.40625, 0]);
    mapa = L.map('mapa', {
      zoomControl: false, minZoom: 8, maxZoom: 17, zoomSnap: .5, wheelPxPerZoomLevel: 90,
      maxBounds: limites.pad(.1), maxBoundsViscosity: .8,
      renderer: L.canvas({ tolerance: 10, padding: .3 }),
      attributionControl: true
    });
    mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    mapa.createPane('rota').style.zIndex = 390;
    rendRota = L.canvas({ pane: 'rota', padding: .3 });
    trocarModo(modo, true);
    const pts = D.locais.map((l) => [l.lat, l.lng]);
    mapa.fitBounds(L.latLngBounds(pts), { padding: [20, 20] });

    grupoPontos = L.layerGroup().addTo(mapa);
    D.locais.forEach((l) => {
      l._m = new Ponto([l.lat, l.lng], estilo(l));
      l._m.on('click', () => abrir(l.id, false));
    });
    desenharPinos();
    mapa.on('contextmenu', (e) => novoPino(e.latlng));
    selecao = L.circleMarker([0, 0], { radius: raio() + 6, color: '#FF3E8A', weight: 3, fill: false, interactive: false });
    desenharPontos();
    SPRITE.addEventListener('load', desenharPontos);
    mapa.on('zoomend', () => {
      const r = raio();
      D.locais.forEach((l) => l._m.setRadius(l.id === destaque ? r * 1.35 : r));
      selecao.setRadius(r + 6);
    });
  }

  function trocarModo(m, primeira) {
    const ts = D.mapa.tile_sets.find((t) => t.name === m) || D.mapa.tile_sets[0];
    modo = ts.name;
    if (camada) mapa.removeLayer(camada);
    camada = new Camada('', {
      padrao: ts.pattern, minZoom: 8, maxZoom: 17, maxNativeZoom: ts.tiles_max_zoom,
      bounds: L.latLngBounds([0, -1.40625], [1.40625, 0]), referrerPolicy: 'no-referrer',
      attribution: 'Mapa © <a href="https://mapgenie.io/grand-theft-auto-6/maps/leonida">MapGenie</a>',
      keepBuffer: 3
    }).addTo(mapa);
    camada.bringToBack();
    $('#mapa').style.background = ts.bg || '#2f90b0';
    const noite = modo === 'Night';
    const b = $('#btn-dia');
    b.classList.toggle('noite', noite);
    b.setAttribute('aria-label', noite ? 'Trocar para mapa de dia' : 'Trocar para mapa noturno');
    b.innerHTML = noite
      ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
      : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>';
    if (!primeira) gravar(CHAVE_MODO, modo);
  }

  function visivel(l) {
    return l.id === destaque || (!ocultas.has(l.c) && !(esconderFeitos && feitos.has(l.id)));
  }

  function desenharPontos() {
    grupoPontos.clearLayers();
    D.locais.forEach((l) => { if (visivel(l)) grupoPontos.addLayer(l._m); });
  }

  // ---------- filtros ----------
  function montarFiltros() {
    const caixa = $('#lista-grupos');
    let h = '';
    D.secoes.forEach((s) => {
      const aberta = !fechadas.has(s.id);
      h += `<section class="secao" data-s="${s.id}">
        <button class="secao-cab" aria-expanded="${aberta}" aria-controls="sec-${s.id}"><h3>${esc(s.nome)}</h3>
        <svg class="ic seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="secao-corpo" id="sec-${s.id}"${aberta ? '' : ' hidden'}>`;
      D.grupos.filter((g) => g.s === s.id).forEach((g) => {
        const cats = D.categorias.filter((c) => c.g === g.id).sort((a, b) => a.ordem - b.ordem);
        if (!cats.length) return;
        h += `<div class="grupo"><div class="grupo-cab"><h4>${esc(g.nome)}</h4>
          <button class="grupo-alt" data-g="${g.id}"></button></div>${metaTxt('g', g.id)}<div class="cats">`;
        cats.forEach((c) => {
          h += `<button class="cat" data-c="${c.id}" aria-pressed="false">${ico(c)}<span class="cat-nome">${esc(c.nome)}${metaTxt('c', c.id)}</span><small></small></button>`;
        });
        h += '</div></div>';
      });
      h += '</div></section>';
    });
    caixa.innerHTML = h;
    $('#esconder-feitos').checked = esconderFeitos;
    pintarFiltros();
  }

  function pintarFiltros() {
    document.querySelectorAll('.cat').forEach((b) => {
      const id = +b.dataset.c, on = !ocultas.has(id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      const ls = locaisPorCat.get(id), c = catPorId.get(id);
      if (conta(c)) {
        const f = ls.filter((l) => feitos.has(l.id)).length;
        b.querySelector('small').textContent = `${f}/${ls.length}`;
        b.classList.toggle('completa', f === ls.length);
      } else {
        const f = ls.filter((l) => feitos.has(l.id)).length;
        b.querySelector('small').textContent = f ? `${f}/${ls.length}` : ls.length;
      }
    });
    document.querySelectorAll('.grupo-alt').forEach((b) => {
      const g = +b.dataset.g;
      const todas = D.categorias.filter((c) => c.g === g).every((c) => !ocultas.has(c.id));
      b.textContent = todas ? 'Esconder grupo' : 'Mostrar grupo';
    });
  }

  function mudouFiltro() {
    destaque = 0;
    gravar(CHAVE_OCULTAS, [...ocultas]);
    pintarFiltros();
    desenharPontos();
  }

  // ---------- progresso ----------
  function atualizarProgresso() {
    // só Coleções e Atividades contam (Locais é referência, como no MapGenie)
    const valem = D.locais.filter((l) => conta(catPorId.get(l.c)));
    const total = valem.length, feitosN = valem.filter((l) => feitos.has(l.id)).length;
    const pct = total ? Math.round((feitosN / total) * 1000) / 10 : 0;
    const pctTxt = pct.toString().replace('.', ',');
    $('#progresso-mini').innerHTML = `<b>${feitosN}</b>/${total}<span>${pctTxt}% feito</span>`;
    $('#prog-total').innerHTML = `<div class="prog-total"><div class="num">${feitosN}<span>/${total}</span></div>
      <p>${pctTxt}% das coleções e atividades</p><div class="barra"><i style="width:${pct}%"></i></div></div>`;
    document.querySelectorAll('.seg').forEach((b) => {
      const on = b.dataset.vista === vista;
      b.classList.toggle('ativa', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $('#prog-dica').textContent = vista === 'bairro'
      ? 'Toque num bairro para ir até ele no mapa.'
      : 'Toque numa linha para ver só ela no mapa.';
    $('#lista-progresso').innerHTML = vista === 'bairro' ? progressoBairros(valem) : progressoTipos();
    pintarListaRotas();
  }

  // aviso fixo de quanto basta para os 100% (extras.json: metas)
  const metaTxt = (tipo, id) => { const m = D.metas && D.metas[tipo][id]; return m ? `<em class="meta">Pros 100%: ${esc(m)}</em>` : ''; };
  function linhaProg(attr, icone, nome, f, t, meta = '') {
    return `<button class="prog-c${f === t ? ' completo' : ''}${icone ? '' : ' sem-ico'}" ${attr}>${icone}<span>${esc(nome)}${meta}</span><b>${f}/${t}</b>
      <span class="barra"><i style="width:${t ? (f / t) * 100 : 0}%"></i></span></button>`;
  }

  // por bairro: agrupado pelos 5 condados, bairros em ordem alfabética
  function progressoBairros(valem) {
    const porCond = new Map();
    valem.forEach((l) => {
      if (!l.r) return;
      const cond = (D.condados && D.condados[l.r]) || l.r;
      if (!porCond.has(cond)) porCond.set(cond, new Map());
      const bs = porCond.get(cond);
      if (!bs.has(l.r)) bs.set(l.r, [0, 0]);
      const v = bs.get(l.r);
      v[1]++;
      if (feitos.has(l.id)) v[0]++;
    });
    const nome = (id) => D.regioes[id] || '';
    let h = '';
    [...porCond.keys()].sort((a, b) => nome(a).localeCompare(nome(b), 'pt-BR')).forEach((cond) => {
      const bs = porCond.get(cond);
      let gt = 0, gf = 0, linhas = '';
      [...bs.keys()].sort((a, b) => nome(a).localeCompare(nome(b), 'pt-BR')).forEach((r) => {
        const [f, t] = bs.get(r);
        gt += t; gf += f;
        linhas += linhaProg(`data-bairro="${r}"`, '', nome(r), f, t);
      });
      h += `<section class="prog-g"><h3>${esc(nome(cond))}<span>${gf}/${gt}</span></h3>${linhas}</section>`;
    });
    return h;
  }

  function progressoTipos() {
    let h = '';
    D.secoes.filter((s) => s.conta).forEach((s) => {
      D.grupos.filter((g) => g.s === s.id).forEach((g) => {
        const cats = D.categorias.filter((c) => c.g === g.id).sort((a, b) => a.ordem - b.ordem);
        let gt = 0, gf = 0, linhas = '';
        cats.forEach((c) => {
          const ls = locaisPorCat.get(c.id), t = ls.length, f = ls.filter((l) => feitos.has(l.id)).length;
          gt += t; gf += f;
          linhas += linhaProg(`data-so="${c.id}"`, ico(c), c.nome, f, t, metaTxt('c', c.id));
        });
        h += `<section class="prog-g"><h3>${esc(g.nome)}<span>${gf}/${gt}</span></h3>${metaTxt('g', g.id)}${linhas}</section>`;
      });
    });
    return h;
  }


  // ---------- rotas: ordem mais curta para passar por todos os pontos de um tipo (rotas.json) ----------
  const CHAVE_ROTA = P + 'rota';
  let ROTAS = null, rota = null, rotaAntes = null, rotaIdx = -1, rendRota = null, camadaRota = null;
  async function carregarRotas() {
    if (ROTAS) return ROTAS;
    try { ROTAS = (await (await fetch('rotas.json', { cache: 'no-cache' })).json()).rotas || []; } catch { ROTAS = []; }
    ROTAS.forEach((r) => { r.cats = r.cats.filter((c) => catPorId.has(c)); });
    ROTAS = ROTAS.filter((r) => r.cats.length);
    pintarListaRotas();
    if (atual) pintarRotaCartao(atual);
    return ROTAS;
  }
  // ids na ordem da rota; ponto novo que ainda não está na rota vai para o fim
  function idsDaRota(r) {
    const ids = r.ordem.filter((id) => porId.has(id) && r.cats.includes(porId.get(id).c));
    const tem = new Set(ids);
    r.cats.forEach((c) => (locaisPorCat.get(c) || []).forEach((l) => { if (!tem.has(l.id)) ids.push(l.id); }));
    return ids;
  }
  // só o que falta, na ordem mais curta: parte da ordem pronta e desfaz os cruzamentos que sobram ao tirar pontos (2-opt)
  function pendentesDaRota(r) {
    const todos = idsDaRota(r), ids = todos.filter((id) => !feitos.has(id)), n = ids.length;
    if (n === todos.length || n < 4) return ids;
    const p = ids.map((id) => porId.get(id));
    const dist = (a, b) => Math.hypot(a.lat - b.lat, a.lng - b.lng);
    for (let volta = 0, melhorou = true; melhorou && volta < 12; volta++) {
      melhorou = false;
      for (let i = 0; i < n - 2; i++) for (let j = i + 2; j < n; j++) {
        const ganho = dist(p[i], p[i + 1]) + (j + 1 < n ? dist(p[j], p[j + 1]) : 0) - dist(p[i], p[j]) - (j + 1 < n ? dist(p[i + 1], p[j + 1]) : 0);
        if (ganho > 1e-9) { for (let a = i + 1, b = j; a < b; a++, b--) { const t = p[a]; p[a] = p[b]; p[b] = t; } melhorou = true; }
      }
    }
    return p.map((l) => l.id);
  }
  const rotasDe = (cid) => (ROTAS || []).filter((r) => r.cats.includes(cid)).sort((x, y) => (x.todos ? 1 : 0) - (y.todos ? 1 : 0));
  const feitosDaRota = (r) => idsDaRota(r).filter((id) => feitos.has(id)).length;
  function iniciarRota(r, enquadrar = true) {
    if (feitosDaRota(r) === idsDaRota(r).length) { aviso('Essa rota já está completa.'); return; }
    if (so) sairDoSo();
    if (!rota) rotaAntes = [...ocultas];
    rota = r; rota._ids = pendentesDaRota(r); rotaIdx = -1;
    ocultas = new Set(D.categorias.filter((c) => !r.cats.includes(c.id)).map((c) => c.id));
    mudouFiltro();
    gravar(CHAVE_ROTA, { id: r.id, antes: rotaAntes });
    desenharRota(); pintarRotaBarra();
    if (!enquadrar) return;
    fecharGaveta(); if (atual) fecharCartao();
    mapa.fitBounds(L.latLngBounds(rota._ids.map((id) => { const l = porId.get(id); return [l.lat, l.lng]; })), { padding: [60, 30] });
    const t = rota._ids.length, f = feitosDaRota(r);
    aviso(f ? `Rota só com os ${t} que faltam. Toque em "Próxima" para começar.` : `Rota de ${t} pontos. Toque em "Próxima" para ir ao primeiro.`);
  }
  function sairDaRota(restaurar = true) {
    if (!rota) return;
    rota = null; rotaIdx = -1;
    if (camadaRota) { camadaRota.remove(); camadaRota = null; }
    if (camadaCaminho) { camadaCaminho.remove(); camadaCaminho = null; }
    gravar(CHAVE_ROTA, null);
    $('#rota-barra').hidden = true;
    document.body.classList.remove('com-rota');
    if (restaurar && rotaAntes) { ocultas = new Set(rotaAntes); mudouFiltro(); }
    rotaAntes = null;
    if (atual) pintarRotaCartao(atual);
  }
  function desenharRota() {
    if (camadaRota) camadaRota.remove();
    const pts = rota._ids.filter((id) => !feitos.has(id)).map((id) => { const l = porId.get(id); return [l.lat, l.lng]; });
    if (!pts.length) { camadaRota = null; return; }
    camadaRota = L.layerGroup([
      L.polyline(pts, { renderer: rendRota, color: '#fff', weight: 7, opacity: .85, interactive: false, lineJoin: 'round' }),
      L.polyline(pts, { renderer: rendRota, color: '#C13584', weight: 4, opacity: 1, interactive: false, lineJoin: 'round' }),
      L.circleMarker(pts[0], { renderer: rendRota, radius: 9, color: '#fff', weight: 3, fillColor: '#2BC48A', fillOpacity: 1, interactive: false }),
    ]).addTo(mapa);
  }
  function pintarRotaBarra() {
    const b = $('#rota-barra'); b.hidden = !rota;
    document.body.classList.toggle('com-rota', !!rota);
    if (!rota) return;
    const t = rota._ids.length, tudo = idsDaRota(rota).length, f = feitosDaRota(rota);
    $('#rota-nome').innerHTML = `<b>${esc(rota.nome)}</b><small>${rotaIdx >= 0 ? `parada ${rotaIdx + 1} de ${t} · ` : ''}${f}/${tudo} feitos</small>`;
  }
  // próxima (ou anterior) parada que ainda falta
  function irNaRota(passo) {
    if (!rota) return;
    const ids = rota._ids, n = ids.length;
    let i = rotaIdx;
    if (i < 0 && passo < 0) i = n;
    for (let k = 0; k < n; k++) {
      i += passo;
      if (i < 0 || i >= n) break;
      if (!feitos.has(ids[i])) { const de = rotaIdx >= 0 ? porId.get(ids[rotaIdx]) : null; abrir(ids[i]); desenharCaminho(de, porId.get(ids[i])); return; }
    }
    aviso(passo > 0 ? (feitosDaRota(rota) === idsDaRota(rota).length ? 'Rota completa!' : 'Não falta nada daqui pra frente. Toque em ‹ para voltar.') : 'Não falta nada antes desta parada.');
  }
  function pintarRotaCartao(l) {
    const box = $('#cartao-rotas'), info = $('#cartao-rota');
    const naRota = rota && rota._ids.includes(l.id);
    if (rota) { rotaIdx = naRota ? rota._ids.indexOf(l.id) : rotaIdx; pintarRotaBarra(); }
    info.hidden = !naRota;
    if (naRota) info.textContent = `Rota ${rota.nome}: parada ${rotaIdx + 1} de ${rota._ids.length}`;
    const rs = rotasDe(l.c).filter((r) => !(rota && rota.id === r.id));
    box.hidden = !rs.length && !naRota;
    box.innerHTML = (naRota ? '<div class="rota-nav"><button class="btn btn-2" data-rota-passo="-1" aria-label="Parada anterior que falta">‹ Anterior</button><button class="btn" data-rota-passo="1">Próxima parada ›</button></div>' : '') + rs.map((r) => `<button class="btn btn-2 btn-rota" data-rota="${esc(r.id)}">${r.todos ? `Rota de ${esc(r.nome.replace('Todos: ', 'todos os '))}` : `Fazer a rota de ${esc(r.nome)}`} <small>(${((n, f) => (f ? (f === n ? 'completa' : `faltam ${n - f}`) : n))(idsDaRota(r).length, feitosDaRota(r))})</small></button>`).join('');
  }
  function pintarListaRotas() {
    const box = $('#lista-rotas'); if (!box || !ROTAS) return;
    const grupos = new Map();
    ROTAS.forEach((r) => { if (!grupos.has(r.grupo)) grupos.set(r.grupo, []); grupos.get(r.grupo).push(r); });
    let h = '';
    grupos.forEach((rs, g) => {
      let linhas = '';
      rs.sort((x, y) => (y.todos ? 1 : 0) - (x.todos ? 1 : 0)).forEach((r) => {
        const t = idsDaRota(r).length, f = feitosDaRota(r);
        linhas += linhaProg(`data-rota="${esc(r.id)}"`, ico(catPorId.get(r.cats[0])), r.nome + (rota && rota.id === r.id ? ' (ativa)' : ''), f, t);
      });
      h += `<section class="prog-g"><h3>${esc(g)}</h3>${linhas}</section>`;
    });
    box.innerHTML = h;
  }
  function retomarRota() {
    const s = ler(CHAVE_ROTA, null);
    if (!s || !ROTAS) return;
    const r = ROTAS.find((x) => x.id === s.id);
    if (!r) { gravar(CHAVE_ROTA, null); return; }
    rotaAntes = s.antes || null;
    rota = r; rota._ids = pendentesDaRota(r);
    desenharRota(); pintarRotaBarra();
  }

  // ---------- meus: favoritos, notas, marcadores e filtros salvos (ficam só neste aparelho) ----------
  const salvarMeus = (semSync) => { gravar(CHAVE_NOTAS, notas); gravar(CHAVE_FAVS, [...favs]); gravar(CHAVE_PINOS, pinos); gravar(CHAVE_FILTROS, filtrosSalvos); if (semSync !== true) agendarSync(); };
  function desenharPinos() {
    if (camadaPinos) camadaPinos.remove();
    camadaPinos = L.layerGroup();
    if (verPinos) pinos.forEach((p) => {
      const m = L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#8B5CF6', fillOpacity: 1, bubblingMouseEvents: false });
      m.on('click', () => abrirPino(p.id));
      camadaPinos.addLayer(m);
    });
    camadaPinos.addTo(mapa);
  }
  function novoPino(ll) {
    const t = prompt('Nome do marcador:', 'Meu marcador ' + (pinos.length + 1));
    if (t === null) return;
    const p = { id: 'm' + Date.now().toString(36), lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), t: t.trim().slice(0, 80) || 'Meu marcador', n: '' };
    pinos.push(p); salvarMeus();
    if (!verPinos) { verPinos = true; gravar(CHAVE_VER_PINOS, true); }
    desenharPinos(); pintarMeus();
    abrirPino(p.id);
  }
  function abrirPino(id) {
    const p = pinos.find((x) => x.id === id);
    if (!p) return;
    if (atual) fecharCartao();
    pinoAtual = p;
    const cartao = $('#cartao');
    cartao.classList.add('e-pino');
    $('#cartao-cor').outerHTML = '<span class="ico ico-pino" id="cartao-cor"></span>';
    $('#cartao-cat').textContent = 'Meu marcador';
    $('#cartao-titulo').textContent = p.t;
    $('#cartao-regiao').hidden = true;
    pintarNota();
    cartao.hidden = false; cartao.scrollTop = 0;
    fecharGaveta();
    selecao.setLatLng([p.lat, p.lng]).addTo(mapa);
    afastarDoCartao(p);
  }
  // nota do ponto aberto (ou do marcador)
  const notaDe = () => (pinoAtual ? pinoAtual.n : atual ? notas[atual.id] : '') || '';
  function pintarNota() {
    const n = notaDe(), ta = $('#cartao-nota');
    ta.value = n; ta.hidden = !n;
    $('#btn-nota').textContent = n ? '✎ Nota' : '✎ Adicionar nota';
    if (atual) { const f = favs.has(atual.id); const b = $('#btn-fav'); b.textContent = f ? '★ Favorito' : '☆ Favoritar'; b.classList.toggle('on-fav', f); b.setAttribute('aria-pressed', String(f)); }
  }
  let tNota;
  function mudouNota() {
    const v = $('#cartao-nota').value.trim();
    $('#btn-nota').textContent = v ? '✎ Nota' : '✎ Adicionar nota';
    if (pinoAtual) pinoAtual.n = v;
    else if (atual) { if (v) notas[atual.id] = v; else delete notas[atual.id]; atual._m.setStyle(estilo(atual)); }
    clearTimeout(tNota); tNota = setTimeout(() => { salvarMeus(); pintarMeus(); }, 400);
  }
  function alternarFav(l) {
    favs.has(l.id) ? favs.delete(l.id) : favs.add(l.id);
    salvarMeus(); l._m.setStyle(estilo(l)); pintarNota(); pintarMeus();
  }
  function salvarFiltro() {
    const n = prompt('Nome deste filtro:', so ? (so.cem ? 'Pros 100%' : so.cats ? so.nome : catPorId.get(so.c).nome) : 'Meu filtro ' + (filtrosSalvos.length + 1));
    if (n === null) return;
    filtrosSalvos.push({ n: n.trim().slice(0, 40) || 'Filtro', o: [...ocultas], f: esconderFeitos });
    salvarMeus(); pintarMeus(); aviso('Filtro salvo.');
  }
  function usarFiltro(i) {
    const f = filtrosSalvos[i]; if (!f) return;
    if (rota) sairDaRota(false);
    largarSo();
    ocultas = new Set(f.o.filter((c) => catPorId.has(c)));
    esconderFeitos = !!f.f; gravar(CHAVE_ESC_FEITOS, esconderFeitos); $('#esconder-feitos').checked = esconderFeitos;
    mudouFiltro(); fecharGaveta(); aviso('Filtro: ' + f.n);
  }
  function linhaMeu(attr, icone, t, sub) {
    return `<button class="meu-l" ${attr}>${icone}<span class="res-txt"><span class="res-t">${esc(t)}</span>${sub ? `<span class="res-s">${esc(sub)}</span>` : ''}</span></button>`;
  }
  function pintarMeus() {
    if (!$('#lista-favs')) return;
    const nv = [...novos].map((id) => porId.get(id)).filter(Boolean);
    $('#bloco-novos').hidden = !nv.length;
    $('#lista-novos').innerHTML = nv.slice(0, 60).map((l) => linhaMeu(`data-ir="${l.id}"`, ico(catPorId.get(l.c)), l.t, catPorId.get(l.c).nome + (l.r ? ' · ' + D.regioes[l.r] : ''))).join('') + (nv.length > 60 ? `<p class="texto mudo">E mais ${nv.length - 60}.</p>` : '');
    $('#lista-filtros').innerHTML = filtrosSalvos.map((f, i) => `<span class="chip chip-filtro"><button data-filtro="${i}">${esc(f.n)}</button><button data-filtro-x="${i}" aria-label="Apagar filtro ${esc(f.n)}">×</button></span>`).join('') + '<button class="chip" id="salvar-filtro">+ Salvar filtro atual</button>';
    $('#ver-pinos').checked = verPinos;
    $('#lista-pinos').innerHTML = pinos.map((p) => linhaMeu(`data-pino="${p.id}"`, '<span class="ico ico-pino" aria-hidden="true"></span>', p.t, p.n)).join('');
    const sub = (l) => catPorId.get(l.c).nome + (l.r ? ' · ' + D.regioes[l.r] : '');
    const fs = [...favs].filter((id) => porId.has(id)).map((id) => porId.get(id));
    $('#lista-favs').innerHTML = fs.length ? fs.map((l) => linhaMeu(`data-ir="${l.id}"`, ico(catPorId.get(l.c)), l.t, sub(l))).join('') : '<p class="texto mudo">Nenhum ainda. Abra um ponto e toque em ☆ Favoritar.</p>';
    const ns = Object.keys(notas).map(Number).filter((id) => porId.has(id)).map((id) => porId.get(id));
    $('#lista-notas').innerHTML = ns.length ? ns.map((l) => linhaMeu(`data-ir="${l.id}"`, ico(catPorId.get(l.c)), l.t, notas[l.id])).join('') : '<p class="texto mudo">Nenhuma ainda. Abra um ponto e toque em ✎ Adicionar nota.</p>';
  }

  // miniatura do mapa em volta de um ponto (cartões do guia): 4 blocos do mapa, com o ponto no centro
  function mini(id, z = 13) {
    const l = porId.get(id); if (!l) return '';
    const n = 256 * 2 ** z, s = Math.sin(l.lat * Math.PI / 180);
    const px = (l.lng + 180) / 360 * n, py = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
    const x0 = Math.floor(px / 256 - .5), y0 = Math.floor(py / 256 - .5), pad = D.mapa.tile_sets[0].pattern;
    let h = '';
    for (let i = 0; i < 4; i++) {
      const x = x0 + (i & 1), y = y0 + (i >> 1);
      h += `<img data-mini src="${TILES + pad.replace('{z}', z).replace('{x}', x).replace('{y}', y)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()" loading="lazy" decoding="async" style="left:calc(50% + ${Math.round(x * 256 - px)}px);top:calc(50% + ${Math.round(y * 256 - py)}px)">`;
    }
    return h;
  }

  // ---------- novidades ----------
  function conferirNovidades() {
    const ids = D.locais.map((l) => l.id);
    const vistos = ler(CHAVE_VISTOS, null);
    if (vistos !== null) {
      let ant = 0; const velhos = new Set(String(vistos).split('.').filter(Boolean).map((x) => (ant += parseInt(x, 36))));
      ids.forEach((id) => { if (!velhos.has(id)) novos.add(id); });
    }
    novos = new Set([...novos].filter((id) => porId.has(id)));
    gravar(CHAVE_NOVOS, [...novos]);
    gravar(CHAVE_VISTOS, codificar(ids));
  }
  function limparNovidades() {
    const ls = [...novos].map((id) => porId.get(id)).filter(Boolean);
    novos.clear(); gravar(CHAVE_NOVOS, []); gravar(CHAVE_NOVOS + '-aviso', 0);
    ls.forEach((l) => l._m.setStyle(estilo(l)));
    pintarMeus();
  }

  // ---------- bairros: divisas dos bairros e condados (bairros.json, só carrega quando liga) ----------
  const COR_CONDADO = ['#FF3E8A', '#5AB8FF', '#FFB547', '#4BE3A4', '#B78CFF', '#FF8A5B'];
  let divisasCondados = null;
  async function carregarContornos() {
    if (contornos) return contornos;
    const j = await (await fetch('bairros.json')).json();
    const conds = [...new Set(Object.values(D.condados || {}))];
    const medir = (anel) => { let a = 0, cx = 0, cy = 0; anel.forEach((p, i) => { const q = anel[(i + 1) % anel.length], k = p[1] * q[0] - q[1] * p[0]; a += k; cx += (p[1] + q[1]) * k; cy += (p[0] + q[0]) * k; }); a /= 2; return { area: Math.abs(a), centro: a ? [cy / (6 * a), cx / (6 * a)] : anel[0] }; };
    contornos = Object.entries(j.bairros).filter(([r]) => D.regioes[r]).map(([r, aneis]) => {
      const { area, centro } = medir(aneis[0]), cond = D.condados ? D.condados[r] : 0;
      return { r: +r, aneis, area, centro, cor: COR_CONDADO[Math.max(0, conds.indexOf(cond)) % COR_CONDADO.length] };
    });
    divisasCondados = Object.entries(j.condados).filter(([r]) => conds.includes(+r)).map(([, aneis]) => aneis);
    return contornos;
  }
  function progressoDoBairro(r) {
    const ls = D.locais.filter((l) => l.r === r && conta(catPorId.get(l.c)));
    return [ls.filter((l) => feitos.has(l.id)).length, ls.length];
  }
  async function desenharBairros() {
    if (camadaBairros) { camadaBairros.remove(); camadaBairros = null; }
    if (rotulosBairros) { rotulosBairros.remove(); rotulosBairros = null; }
    if (!verBairros) return;
    try { await carregarContornos(); } catch { aviso('Não deu para carregar os bairros.'); return; }
    if (!verBairros || camadaBairros) return;
    if (!mapa.getPane('bairros')) { mapa.createPane('bairros').style.zIndex = 350; mapa.getPane('bairros').style.pointerEvents = 'none'; }
    const rend = L.canvas({ pane: 'bairros', padding: .3 });
    const camadas = contornos.map((c) => L.polygon(c.aneis, {
      renderer: rend, interactive: false, color: c.cor, weight: c.r === bairroSel ? 3.5 : 1.2, opacity: c.r === bairroSel ? 1 : .75,
      fillColor: c.cor, fillOpacity: c.r === bairroSel ? .22 : .05, dashArray: c.r === bairroSel ? null : '4 4'
    }));
    divisasCondados.forEach((aneis) => camadas.push(L.polygon(aneis, { renderer: rend, interactive: false, color: '#fff', weight: 2.5, opacity: .7, fill: false })));
    camadaBairros = L.layerGroup(camadas).addTo(mapa);
    rotulosBairros = L.layerGroup(contornos.map((c) => L.marker(c.centro, { interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'rot-bairro', html: `<span style="--c:${c.cor}">${esc(D.regioes[c.r])}</span>`, iconSize: null }) })));
    mostrarRotulos();
  }
  function mostrarRotulos() {
    if (!rotulosBairros) return;
    const z = mapa.getZoom() >= 11;
    if (z && !mapa.hasLayer(rotulosBairros)) rotulosBairros.addTo(mapa);
    if (!z && mapa.hasLayer(rotulosBairros)) rotulosBairros.remove();
  }
  // toque no mapa com os bairros ligados: diz qual bairro é e quanto falta
  function bairroNoPonto(ll) {
    if (!contornos) return null;
    const x = ll.lng, y = ll.lat;
    const dentro = (anel) => { let d = false; for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) { const [yi, xi] = anel[i], [yj, xj] = anel[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; };
    const achou = contornos.filter((c) => dentro(c.aneis[0])).sort((a, b) => a.area - b.area)[0];
    return achou ? achou.r : null;
  }

  // ---------- caminho pelas ruas (ruas.png: grade das ruas tirada do mapa; 1 célula = 4 px do zoom 13) ----------
  const RUAS_X0 = 4073 * 64, RUAS_Y0 = 4070 * 64, RUAS_ESC = 256 * 8192 / 4; // célula global = px do zoom 11
  let RUAS = null, carregandoRuas = null;
  const CHAVE_VER_RUAS = P + 'caminho-ruas';
  let verRuas = ler(CHAVE_VER_RUAS, true), camadaCaminho = null;
  function carregarRuas() {
    if (RUAS) return Promise.resolve(RUAS);
    if (carregandoRuas) return carregandoRuas;
    carregandoRuas = new Promise((ok, erro) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
        const d = cx.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height);
        for (let i = 0; i < g.length; i++) g[i] = d[i * 4] > 127 ? 1 : 0;
        RUAS = { w: c.width, h: c.height, g }; ok(RUAS);
      };
      img.onerror = erro; img.src = 'ruas.png';
    });
    return carregandoRuas;
  }
  const paraCelula = (lat, lng) => {
    const X = (lng + 180) / 360 * RUAS_ESC, r = lat * Math.PI / 180, Y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * RUAS_ESC;
    return [Math.round(X - RUAS_X0), Math.round(Y - RUAS_Y0)];
  };
  const daCelula = (x, y) => {
    const X = (x + RUAS_X0 + .5) / RUAS_ESC, Y = (y + RUAS_Y0 + .5) / RUAS_ESC;
    return [Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI, X * 360 - 180];
  };
  // A* em 8 direções: rua custa 1, fora da rua custa 7 (dá para sair da rua no começo e no fim)
  function caminhoPelasRuas(a, b) {
    const { w, h, g } = RUAS;
    let [sx, sy] = paraCelula(a.lat, a.lng), [ex, ey] = paraCelula(b.lat, b.lng);
    const den = (v, m) => Math.max(0, Math.min(m - 1, v));
    sx = den(sx, w); sy = den(sy, h); ex = den(ex, w); ey = den(ey, h);
    const ini = sy * w + sx, alvo = ey * w + ex, n = w * h;
    const custo = new Float32Array(n).fill(Infinity), pai = new Int32Array(n).fill(-1), fechado = new Uint8Array(n);
    const hp = [], hf = [];
    const pushH = (i, f) => { let k = hp.length; hp.push(i); hf.push(f); while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = i; hf[k] = f; };
    const popH = () => { const top = hp[0], li = hp.pop(), lf = hf.pop(); if (hp.length) { let k = 0; const m = hp.length; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hp[k] = hp[c]; hf[k] = hf[c]; k = c; } hp[k] = li; hf[k] = lf; } return top; };
    const heur = (i) => { const dx = Math.abs(i % w - ex), dy = Math.abs(((i / w) | 0) - ey); return 1.25 * (Math.max(dx, dy) + .414 * Math.min(dx, dy)); };
    custo[ini] = 0; pushH(ini, heur(ini));
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
    let passos = 0;
    while (hp.length) {
      const i = popH();
      if (fechado[i]) continue;
      if (i === alvo) break;
      fechado[i] = 1;
      if (++passos > 400000) return null;
      const x = i % w, y = (i / w) | 0;
      for (let k = 0; k < 8; k++) {
        const nx = x + DX[k], ny = y + DY[k];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (fechado[j]) continue;
        const c = custo[i] + DL[k] * (g[j] ? 1 : 7);
        if (c < custo[j]) { custo[j] = c; pai[j] = i; pushH(j, c + heur(j)); }
      }
    }
    if (pai[alvo] < 0 && alvo !== ini) return null;
    const pts = [[b.lat, b.lng]];
    for (let i = pai[alvo]; i >= 0 && i !== ini; i = pai[i]) pts.push(daCelula(i % w, (i / w) | 0));
    pts.push([a.lat, a.lng]);
    return pts.reverse();
  }
  async function desenharCaminho(a, b) {
    if (camadaCaminho) { camadaCaminho.remove(); camadaCaminho = null; }
    if (!verRuas || !a || !b || a === b) return;
    try { await carregarRuas(); } catch { return; }
    const pts = caminhoPelasRuas(a, b);
    if (!pts || !rota) return;
    if (camadaCaminho) camadaCaminho.remove();
    camadaCaminho = L.layerGroup([
      L.polyline(pts, { renderer: rendRota, color: '#0E1430', weight: 8, opacity: .55, interactive: false, lineJoin: 'round', smoothFactor: 4 }),
      L.polyline(pts, { renderer: rendRota, color: '#5AB8FF', weight: 4.5, opacity: 1, interactive: false, lineJoin: 'round', smoothFactor: 4 }),
    ]).addTo(mapa);
  }

  async function tocarBairro(ll) {
    if (!contornos) { try { await carregarContornos(); } catch { return; } }
    const r = bairroNoPonto(ll);
    bairroSel = r; desenharBairros();
    if (!r) return;
    const [f, t] = progressoDoBairro(r), cond = D.condados && D.regioes[D.condados[r]];
    aviso(`${D.regioes[r]}${cond ? ' (' + cond + ')' : ''}: ${t ? (f === t ? 'tudo feito ✓' : `${f}/${t} feitos, falta${t - f > 1 ? 'm' : ''} ${t - f}`) : 'nada que conta pro progresso'}.`);
  }

  // ---------- só esta categoria ----------
  function soCategoria(id) {
    if (rota) sairDaRota(false);
    const antes = so ? so.antes : [...ocultas];
    so = { c: id, antes };
    ocultas = new Set(D.categorias.filter((c) => c.id !== id).map((c) => c.id));
    gravar(CHAVE_SO, so);
    mudouFiltro();
    pintarSo();
    const ls = locaisPorCat.get(id).filter(visivel);
    if (ls.length) mostrarArea(ls);
    else { fecharGaveta(); aviso(esconderFeitos ? 'Você já fez tudo desta categoria.' : 'Nada desta categoria no mapa.'); }
  }

  // só as categorias que entram nos 100% (extras.json: cem)
  function verCem() {
    if (rota) sairDaRota();
    if (atual) fecharCartao();
    const antes = so ? so.antes : [...ocultas], cem = new Set(D.cem);
    so = { cem: true, antes };
    ocultas = new Set(D.categorias.filter((c) => !cem.has(c.id)).map((c) => c.id));
    gravar(CHAVE_SO, so); mudouFiltro(); pintarSo(); fecharGaveta();
  }

  // várias categorias de uma vez (busca: "cartas", "acrobacias")
  function verCats(cats, nome) {
    if (cats.length === 1) { verSo(cats[0]); return; }
    if (rota) sairDaRota();
    if (atual) fecharCartao();
    const antes = so ? so.antes : [...ocultas];
    so = { cats, nome, antes };
    ocultas = new Set(D.categorias.filter((c) => !cats.includes(c.id)).map((c) => c.id));
    gravar(CHAVE_SO, so); mudouFiltro(); pintarSo();
    const ls = D.locais.filter((l) => cats.includes(l.c) && visivel(l));
    if (ls.length) mostrarArea(ls); else { fecharGaveta(); aviso('Você já fez tudo daqui.'); }
  }

  function sairDoSo() {
    if (!so) return;
    ocultas = new Set(so.antes);
    so = null;
    gravar(CHAVE_SO, null);
    mudouFiltro();
    pintarSo();
  }

  // mexeu no filtro na mão: o modo "só" acaba e fica o filtro novo
  function largarSo() {
    if (!so) return;
    so = null;
    gravar(CHAVE_SO, null);
    pintarSo();
  }

  function pintarSo() {
    $('#so-barra').hidden = !so;
    if (so) $('#so-nome').textContent = so.cem ? 'Só o que conta pros 100%' : 'Só: ' + (so.cats ? so.nome : catPorId.get(so.c).nome);
    if (atual) pintarBotaoSo();
  }

  function pintarBotaoSo() {
    const c = catPorId.get(atual.c), ativo = so && so.c === c.id;
    $('#btn-so').textContent = ativo ? 'Mostrar o resto do mapa' : `Ver só ${c.nome} no mapa`;
  }

  // enquadra uma lista de locais no mapa
  function mostrarArea(ls) {
    fecharGaveta();
    if (atual) fecharCartao();
    mapa.stop();
    mapa.fitBounds(L.latLngBounds(ls.map((l) => [l.lat, l.lng])), { padding: [70, 40], maxZoom: 14, animate: true });
  }

  function irParaBairro(r) {
    const ls = D.locais.filter((l) => l.r === r && conta(catPorId.get(l.c)));
    if (!ls.length) return;
    const falta = ls.filter((l) => !feitos.has(l.id)).length;
    mostrarArea(ls);
    aviso(falta ? `${D.regioes[r]}: falta${falta > 1 ? 'm' : ''} ${falta}.` : `${D.regioes[r]}: tudo feito.`);
  }

  // ---------- cartão ----------
  function inline(s) {
    let t = esc(s);
    t = t.replace(/\|\|(.+?)\|\|/g, '<span class="spoiler" role="button" tabindex="0" aria-label="Spoiler escondido. Toque para ver">$1</span>');
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = window.BOTOES ? window.BOTOES.trocarCodigos(t) : t;
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, url) => {
      const id = /locationIds=(\d+)/.exec(url);
      if (id && porId.has(+id[1])) return `<a href="#${id[1]}" data-ir="${id[1]}">${txt}</a>`;
      if (/^https:\/\//.test(url.replace(/&amp;/g, '&'))) return `<a href="${url}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
      return txt;
    });
    return t;
  }

  function descricao(d) {
    if (!d) return '';
    const out = [];
    let lista = null;
    d.split('\n').forEach((linha) => {
      const li = /^-\s+(.*)$/.exec(linha);
      if (li) { (lista = lista || []).push(`<li>${inline(li[1])}</li>`); return; }
      if (lista) { out.push(`<ul>${lista.join('')}</ul>`); lista = null; }
      if (!linha.trim()) return;
      out.push(/^\*\*[^*]+:\*\*/.test(linha) ? `<p class="campo">${inline(linha)}</p>` : `<p>${inline(linha)}</p>`);
    });
    if (lista) out.push(`<ul>${lista.join('')}</ul>`);
    return out.join('');
  }

  function destacar(l) {
    if (destaque === l.id) return;
    const antes = porId.get(destaque);
    destaque = l.id;
    if (antes) { if (!visivel(antes)) grupoPontos.removeLayer(antes._m); else antes._m.setStyle(estilo(antes)); }
    if (!grupoPontos.hasLayer(l._m)) grupoPontos.addLayer(l._m);
    l._m.setStyle(estilo(l)); l._m.bringToFront();
  }

  function abrir(id, centralizar = true) {
    const l = porId.get(id);
    if (!l) return;
    if (centralizar) destacar(l);
    atual = l; pinoAtual = null;
    const c = catPorId.get(l.c), g = grupoPorId.get(c.g);
    const cartao = $('#cartao');
    cartao.classList.remove('e-pino');
    $('#cartao-cor').outerHTML = ico(c, l).replace('class="ico"', 'class="ico" id="cartao-cor"');
    $('#cartao-cat').textContent = `${c.nome} · ${g.nome}`;
    $('#cartao-titulo').textContent = l.t;
    const reg = [l.r ? D.regioes[l.r] : '', l.tg ? 'Especialidade: ' + l.tg : ''].filter(Boolean).join(' · ');
    $('#cartao-regiao').textContent = reg;
    $('#cartao-regiao').hidden = !reg;
    $('#cartao-cod').hidden = !l.cod;
    $('#cartao-cod b').textContent = l.cod || '';
    $('#cartao-cod b').style.fontSize = l.cod && l.cod.length > 14 ? '16px' : '';
    aba = 0;
    pintarAbas(l);
    pintarRotaCartao(l);
    $('#btn-visual').hidden = !l.vis; $('#btn-visual').textContent = l.vis === 'salao' ? 'Ver cortes e preços deste salão' : 'Ver roupas desta loja';
    $('#btn-seq').hidden = !l.seq; if (l.seq) $('#btn-seq').textContent = `Ver o passo a passo: ${l.seq[1]}`;
    pintarNota();
    $('#btn-feito').hidden = !marcavel(l);
    pintarBotaoSo();
    pintarBotaoFeito();
    cartao.hidden = false;
    cartao.scrollTop = 0;
    fecharGaveta();
    selecao.setLatLng([l.lat, l.lng]).addTo(mapa);
    if (history.replaceState) history.replaceState(null, '', '#' + l.id);
    if (centralizar) irPara(l);
    else afastarDoCartao(l);
  }

  // fotos: fotos/<id>-<n>.webp
  // salões: abas Lucia / Jason, cada uma com fotos (fu), rótulos (fl) e descrição (d) próprias
  let aba = 0;
  const vis = (l) => (l.abas ? l.abas[Math.min(aba, l.abas.length - 1)] : l);
  const fotosDe = (l) => { const v = vis(l); return v.fu ? v.fu : Array.from({ length: l.f || 0 }, (_, i) => `fotos/${l.id}-${i + 1}.webp`); };
  const comFoto = (l) => { const fl = vis(l).fl || [], fs = [], rs = []; fotosDe(l).forEach((s, i) => { if (s) { fs.push(s); rs.push(fl[i]); } }); return { fs, rs }; };

  function pintarAbas(l) {
    const ab = $('#cartao-abas');
    ab.hidden = !l.abas;
    ab.innerHTML = l.abas ? `<p class="sal-titulo">Estilo e Beleza</p><div class="sal-abas" role="tablist">${l.abas.map((a, i) => `<button role="tab" class="sal-aba${i === aba ? ' ativa' : ''}" aria-selected="${i === aba}" data-aba="${i}">${esc(a.n)}</button>`).join('')}</div>` : '';
    pintarFotos(l);
    const c = catPorId.get(l.c);
    $('#cartao-desc').innerHTML = descricao(vis(l).d) || (c && c.info ? `<p>${esc(c.info)}</p>` : '');
  }

  function pintarFotos(l) {
    const box = $('#cartao-fotos'), fs = fotosDe(l), n = fs.filter(Boolean).length;
    box.hidden = !fs.length;
    box.scrollLeft = 0;
    const fl = vis(l).fl || [];
    box.classList.toggle('com-rotulo', fl.length > 0);
    let k = 0;
    box.innerHTML = fs.map((src, i) => src ? `<button data-foto="${k}" aria-label="Ver foto ${++k} de ${n}${fl[i] ? ': ' + esc(fl[i]) : ''}">
      <img src="${src}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="960" height="540">${fl[i] ? `<span class="foto-rotulo">${esc(fl[i])}</span>` : ''}</button>`
      : `<div class="foto-vazia"><small>sem foto nos guias</small><span class="foto-rotulo">${esc(fl[i] || '')}</span></div>`).join('');
  }

  function abrirVisor(i) {
    const { fs, rs } = comFoto(atual), v = $('#visor'), box = $('#visor-fotos');
    box.innerHTML = fs.map((src) => `<img src="${src}" referrerpolicy="no-referrer" alt="Foto de ${esc(atual.t)}">`).join('');
    v.hidden = false;
    const conta = () => { const k = Math.round(box.scrollLeft / box.clientWidth), r = rs[k]; $('#visor-conta').textContent = (r ? r + ' — ' : '') + (fs.length > 1 ? `${k + 1} de ${fs.length}` : ''); };
    box.scrollLeft = i * box.clientWidth;
    box.onscroll = conta;
    conta();
    $('#visor-fechar').focus();
  }

  function fecharVisor() {
    $('#visor').hidden = true;
    $('#visor-fotos').innerHTML = '';
  }

  function irPara(l) {
    mapa.stop();
    const z = Math.max(Math.round(mapa.getZoom()), 13);
    mapa.setView([l.lat, l.lng], z, { animate: false });
    afastarDoCartao(l);
  }

  // no celular, sobe o mapa para o ponto não ficar embaixo do cartão
  function topoOcupado() {
    const bs = ['.topo .busca', '#btn-trofeus', '#so-barra'].map((q) => $(q)).filter((e) => e && !e.hidden).map((e) => e.getBoundingClientRect().bottom);
    return Math.max(0, ...bs);
  }
  function afastarDoCartao(l) {
    if (window.innerWidth >= 900) return;
    const fim = window.innerHeight - $('#cartao').offsetHeight, ini = topoOcupado();
    const p = mapa.latLngToContainerPoint([l.lat, l.lng]);
    const alvoY = (ini + fim) / 2;
    if (p.y > fim - 30 || p.y < ini + 24) mapa.panBy([0, p.y - alvoY], { animate: true });
  }

  function fecharCartao() {
    // fechou o ponto que veio do guia ou da busca: traz ele pro meio da tela
    if (atual && atual.id === destaque && window.innerWidth < 900) mapa.panTo([atual.lat, atual.lng], { animate: false });
    $('#cartao').hidden = true;
    atual = null; pinoAtual = null;
    selecao.remove();
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  }

  function pintarBotaoFeito() {
    const b = $('#btn-feito'), f = feitos.has(atual.id);
    b.classList.toggle('feito', f);
    b.textContent = f ? 'Feito  ✓' : 'Marcar como feito';
  }

  function alternarFeito(l) {
    if (!marcavel(l)) return;
    if (feitos.has(l.id)) {
      if (!confirm(`Desmarcar "${l.t}"?\n\nEle volta a aparecer como faltando.`)) return;
      feitos.delete(l.id);
    } else feitos.add(l.id);
    salvarFeitos();
    l._m.setStyle(estilo(l));
    if (esconderFeitos) desenharPontos();
    pintarFiltros();
    atualizarProgresso();
    if (rota) {
      if (!feitos.has(l.id) && rota.cats.includes(l.c) && !rota._ids.includes(l.id)) { rota._ids = pendentesDaRota(rota); rotaIdx = -1; }
      desenharRota(); pintarRotaBarra();
    }
  }

  // ---------- busca ----------
  // outros nomes que dá para digitar; "g" = grupo, número = categoria
  const APELIDOS = {
    g27138: 'cartas cartao baralho cards colecionaveis', g27127: 'acrobacias manobras stunts', g27136: 'corridas rachas', g27134: 'waink scan escanear', g92200: 'cortes cabelo',
    g27131: 'roupas lojas de roupa', g27140: 'operacoes gangues', g27129: 'roubos assaltos',
    29019: 'saltos rampas pulos', 29057: 'paraquedas', 29059: 'voo faca aviao', 29060: 'pontes', 29142: 'drones', 29028: 'fliperama videogame arcade jogos', 29083: 'cofres dinheiro', 29021: 'caixas eletronicos atm',
    29022: 'bancos', 29026: 'joalherias', 29025: 'joalherias', 29041: 'loja de armas municao colete', 29048: 'cabeleireiro barbeiro salao cabelo', 29049: 'tatuagens tattoo', 29032: 'oficina tunar mod', 29029: 'pintar carro limpar estrelas',
    29095: 'carros especiais raros', 29096: 'carros randy', 29097: 'carros moses', 91145: 'carros veiculos', 29099: 'pesca peixes', 29061: 'sinuca bilhar', 29017: 'tiro alvo', 29011: 'basquete', 29013: 'golfe', 29120: 'revistas', 29093: 'livros', 29144: 'murais',
    91116: 'pacotes drogas estoque', 91117: 'tesouros', 91118: 'caixas amarelas', 91119: 'flamingos cocaina', 91120: 'meteoros meteoritos', 91121: 'grafites pichacoes', 91122: 'conteineres scoop', 91123: 'relogios', 91125: 'quadrinhos gibis hq', 91126: 'meditacoes yoga foco', 91127: 'garrafas mensagens',
    91128: 'easter eggs ovos segredos', 91129: 'armas unicas raras', 91130: 'armas chao', 91131: 'eventos aleatorios encontros', 91132: 'caca animais', 91146: 'mergulho debaixo agua', 91147: 'naufragios barcos afundados', 91148: 'pichacoes noflushers bueiros', 91150: 'pecas wyman', 91151: 'laboratorios kitty drogas',
    92301: 'estranhos malucos secundarias', 92401: 'melhorias permanentes vida folego foco', 91139: 'esconderijos casas', 91138: 'hospital', 91136: 'policia delegacia', 29146: 'dobroes moedas ouro', 29055: 'bares bebida', 29056: 'comida', 29053: 'cafe comida', 29033: 'gasolina posto' };
  const SUGESTOES = ['Cartas', 'Acrobacias', 'Easter eggs', 'Corridas', 'Cofres', 'Meteoritos', 'Carros', 'Pontes'];
  const raiz = (t) => (t.length > 3 ? t.replace(/oes$/, 'ao').replace(/s$/, '') : t); // plural e singular dão na mesma
  let atalhos = null, guiaAtalhos = [];
  function montarAtalhos() {
    const pal = (x) => norm(x).split(/[^a-z0-9]+/).filter(Boolean).map(raiz);
    atalhos = [];
    D.grupos.forEach((g) => {
      const cats = D.categorias.filter((c) => c.g === g.id && locaisPorCat.get(c.id).length);
      if (cats.length > 1) atalhos.push({ cats: cats.map((c) => c.id), nome: g.nome, ic: cats[0], tot: cats.reduce((n, c) => n + locaisPorCat.get(c.id).length, 0), p: pal(g.nome), a: pal(APELIDOS['g' + g.id] || ''), peso: 0 });
    });
    D.categorias.forEach((c) => { const t = locaisPorCat.get(c.id).length; if (t) atalhos.push({ cats: [c.id], nome: c.nome, ic: c, tot: t, p: pal(c.nome + ' ' + c.en), a: pal(APELIDOS[c.id] || ''), peso: 1 }); });
    if (window.GUIA) window.GUIA.indice().then((xs) => { guiaAtalhos = xs.map((x) => ({ ...x, p: pal(x.nome), a: [], peso: 2 })); }).catch(() => { /* sem guia */ });
  }
  function acharAtalhos(termos) {
    return atalhos.concat(guiaAtalhos).map((x) => {
      const tem = (ps, t) => ps.some((w) => w.startsWith(t));
      if (!termos.every((t) => tem(x.p, t) || tem(x.a, t))) return null;
      const exato = termos.every((t) => x.p.includes(t) || x.a.includes(t));
      return { x, n: (exato ? 0 : 10) + x.peso };
    }).filter(Boolean).sort((a, b) => a.n - b.n).slice(0, 6).map((r) => r.x);
  }
  function sugerir() {
    const lista = $('#resultados');
    lista.innerHTML = `<li class="res-sug"><p>Busque uma coleção ou um lugar</p>${SUGESTOES.map((t) => `<button data-sug="${t}">${t}</button>`).join('')}</li>`;
    lista.hidden = false;
  }

  function buscar(q) {
    const lista = $('#resultados');
    $('#limpar-busca').hidden = !q;
    if (!q.trim()) { if (document.activeElement === $('#busca')) sugerir(); else { lista.hidden = true; lista.innerHTML = ''; } return; }
    if (!atalhos) montarAtalhos();
    const termos = norm(q).split(/\s+/).filter(Boolean).filter((t, _, a) => a.length === 1 || !/^(de|do|da|dos|das|o|a|os|as)$/.test(t)).map(raiz);
    const ats = acharAtalhos(termos);
    const hAt = ats.map((x) => (x.guia
      ? `<li><button data-guia="${x.guia}" data-sub="${x.sub || ''}"><span class="res-emo" aria-hidden="true">${x.icone || '📖'}</span><span class="res-txt"><span class="res-t">${esc(x.nome)}</span><span class="res-s">${x.sub ? 'Passo a passo' : 'Abrir no guia'}</span></span></button></li>`
      : `<li><button data-cats="${x.cats.join()}" data-nome="${esc(x.nome)}">${ico(x.ic)}<span class="res-txt"><span class="res-t">${esc(x.nome)}</span><span class="res-s">Mostrar só isso no mapa · ${x.tot}</span></span></button></li>`)).join('');
    const achados = [];
    for (const l of D.locais) {
      const c = catPorId.get(l.c);
      const texto = l._busca + (notas[l.id] ? ' ' + norm(notas[l.id]) : '') + ' ' + norm(c.nome) + ' ' + norm(c.en) + ' ' + (l.r ? norm(D.regioes[l.r]) : '');
      if (termos.every((t) => texto.includes(t))) {
        achados.push({ l, peso: termos.every((t) => l._busca.includes(t)) ? 0 : 1 });
        if (achados.length > 400) break;
      }
    }
    achados.sort((a, b) => a.peso - b.peso || a.l.t.localeCompare(b.l.t, 'pt-BR'));
    const meus = pinos.filter((p) => { const t = norm(p.t + ' ' + p.n + ' meu marcador'); return termos.every((x) => t.includes(x)); });
    const hPinos = meus.map((p) => `<li><button data-pino="${p.id}"><span class="ico ico-pino" aria-hidden="true"></span><span class="res-txt"><span class="res-t">${esc(p.t)}</span><span class="res-s">Meu marcador${p.n ? ' · ' + esc(p.n) : ''}</span></span></button></li>`).join('');
    if (!achados.length && (meus.length || ats.length)) lista.innerHTML = hAt + hPinos;
    else if (!achados.length) {
      lista.innerHTML = '<li class="res-vazio">Nada encontrado. Tente o nome do lugar, a categoria ou o bairro.</li>';
    } else {
      lista.innerHTML = hAt + (ats.length ? '<li class="res-sep">Lugares</li>' : '') + hPinos + achados.slice(0, 40).map(({ l }) => {
        const c = catPorId.get(l.c);
        const reg = (l.tg ? ' · ' + esc(l.tg) : '') + (l.r ? ' · ' + esc(D.regioes[l.r]) : '');
        return `<li><button data-ir="${l.id}">${ico(c, l)}
          <span class="res-txt"><span class="res-t">${esc(l.t)}</span><span class="res-s">${esc(c.nome)}${reg}</span></span>
          ${favs.has(l.id) ? '<span class="res-fav" aria-label="favorito">★</span>' : ''}${marcavel(l) && feitos.has(l.id) ? '<span class="res-feito">feito</span>' : ''}</button></li>`;
      }).join('') + (achados.length > 40 ? `<li class="res-vazio">Mostrando 40 de ${achados.length > 400 ? 'mais de 400' : achados.length}. Escreva mais para filtrar.</li>` : '');
    }
    lista.hidden = false;
  }

  // ---------- gaveta ----------
  function fecharGaveta() {
    $('#gaveta').classList.remove('aberta');
    $('#alca').setAttribute('aria-expanded', 'false');
  }

  function trocarAba(nome) {
    document.querySelectorAll('.aba').forEach((a) => {
      const on = a.dataset.aba === nome;
      a.classList.toggle('ativa', on);
      a.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.painel').forEach((p) => { p.hidden = p.dataset.painel !== nome; });
  }

  // ---------- sincronizar celular e PC: um gist secreto na conta do GitHub do usuário ----------
  // junta em 3 vias (o que este aparelho mudou desde a última vez ganha; o resto vem do gist), então desmarcar também passa para o outro aparelho
  const CHAVE_SYNC = 'gta6:sync', ARQ_SYNC = 'mapa-gta6-progresso.json';
  let sync = ler(CHAVE_SYNC, null), tSync, sincronizando = false, deNovo = false;
  function estadoLocal() {
    return { feitos: [...feitos], notas, favoritos: [...favs], marcadores: pinos, filtros: filtrosSalvos };
  }
  function emChaves(e) {
    const m = new Map();
    if (!e) return m;
    (e.feitos || []).forEach((id) => m.set('f' + id, '1'));
    Object.entries(e.notas || {}).forEach(([id, t]) => { if (t) m.set('n' + id, t); });
    (e.favoritos || []).forEach((id) => m.set('s' + id, '1'));
    (e.marcadores || []).forEach((p) => m.set('m' + p.id, JSON.stringify(p)));
    if (e.filtros && e.filtros.length) m.set('filtros', JSON.stringify(e.filtros));
    return m;
  }
  function deChaves(m) {
    const e = { feitos: [], notas: {}, favoritos: [], marcadores: [], filtros: [] };
    [...m.keys()].sort().forEach((k) => {
      const v = m.get(k), id = k.slice(1);
      if (k === 'filtros') e.filtros = JSON.parse(v);
      else if (k[0] === 'f') e.feitos.push(+id);
      else if (k[0] === 'n') e.notas[id] = v;
      else if (k[0] === 's') e.favoritos.push(+id);
      else if (k[0] === 'm') e.marcadores.push(JSON.parse(v));
    });
    return e;
  }
  async function gh(caminho, op = {}) {
    const r = await fetch('https://api.github.com' + caminho, { ...op, cache: 'no-store', headers: { Authorization: 'Bearer ' + sync.token, Accept: 'application/vnd.github+json', ...(op.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (!r.ok) { const e = new Error('github ' + r.status); e.status = r.status; throw e; }
    return r.status === 204 ? null : r.json();
  }
  async function acharGist() {
    for (let pg = 1; pg <= 5; pg++) {
      const lista = await gh(`/gists?per_page=100&page=${pg}`);
      const g = lista.find((x) => x.files && x.files[ARQ_SYNC]);
      if (g) return g.id;
      if (lista.length < 100) break;
    }
    const novo = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Mapa GTA 6 — progresso (não apague)', public: false, files: { [ARQ_SYNC]: { content: JSON.stringify({ app: 'mapa-gta6', estado: {} }) } } }) });
    return novo.id;
  }
  function agendarSync(ms = 3000) {
    if (!sync) return;
    clearTimeout(tSync); tSync = setTimeout(sincronizar, ms);
  }
  async function sincronizar(manual) {
    if (!sync) return;
    if (sincronizando) { deNovo = true; return; }
    sincronizando = true; pintarSync('Sincronizando…');
    try {
      if (!sync.gist) { sync.gist = await acharGist(); gravar(CHAVE_SYNC, sync); }
      const g = await gh('/gists/' + sync.gist);
      const f = g.files[ARQ_SYNC];
      let txt = f ? f.content : '{}';
      if (f && f.truncated) txt = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
      const remoto = emChaves((JSON.parse(txt || '{}') || {}).estado);
      const local = emChaves(estadoLocal()), base = emChaves(sync.base);
      const junto = new Map();
      new Set([...local.keys(), ...remoto.keys(), ...base.keys()]).forEach((k) => {
        const l = local.get(k), b = base.get(k), v = l !== b ? l : remoto.get(k);
        if (v !== undefined) junto.set(k, v);
      });
      const igual = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
      const e = deChaves(junto);
      if (!igual(junto, local)) {
        const antes = feitos.size;
        feitos = new Set(e.feitos); notas = e.notas; favs = new Set(e.favoritos); pinos = e.marcadores; filtrosSalvos = e.filtros;
        salvarFeitos(true); salvarMeus(true);
        aplicarTudo(); desenharPinos(); pintarMeus();
        const d = feitos.size - antes;
        aviso('Sincronizado com o outro aparelho' + (d ? ` (${d > 0 ? '+' : ''}${d} feito${Math.abs(d) > 1 ? 's' : ''})` : '') + '.');
      } else if (manual) aviso('Tudo sincronizado.');
      if (!igual(junto, remoto)) await gh('/gists/' + sync.gist, { method: 'PATCH', body: JSON.stringify({ files: { [ARQ_SYNC]: { content: JSON.stringify({ app: 'mapa-gta6', em: new Date().toISOString(), estado: e }) } } }) });
      sync.base = e; sync.em = Date.now(); gravar(CHAVE_SYNC, sync);
      pintarSync();
    } catch (err) {
      if (err.status === 401 || err.status === 403) { pintarSync('O GitHub recusou o token (venceu ou foi apagado). Desligue e ligue de novo com um token novo.'); if (manual) aviso('Token do GitHub recusado.'); }
      else if (err.status === 404) { sync.gist = null; gravar(CHAVE_SYNC, sync); pintarSync('O gist sumiu; vou criar outro na próxima vez.'); }
      else { pintarSync('Sem internet agora; sincroniza quando voltar.'); if (manual) aviso('Não deu para sincronizar agora.'); }
    } finally {
      sincronizando = false;
      if (deNovo) { deNovo = false; agendarSync(500); }
    }
  }
  function pintarSync(msg) {
    if (!$('#sync-on')) return;
    $('#sync-on').hidden = !sync; $('#sync-off').hidden = !!sync;
    if (!sync) return;
    const quando = sync.em ? new Date(sync.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
    $('#sync-status').textContent = msg || (quando ? `Sincronização ligada. Última vez: ${quando}.` : 'Sincronização ligada.');
  }
  async function ligarSync(token, gist) {
    token = (token || '').trim();
    if (!/^(gh[po]_|github_pat_)\w{20,}$/.test(token)) { aviso('Isso não parece um token do GitHub.'); return; }
    sync = { token, gist: gist || null, base: null, em: 0 };
    gravar(CHAVE_SYNC, sync);
    $('#sync-token').value = '';
    await sincronizar(true);
  }
  function desligarSync() {
    if (!confirm('Desligar a sincronização neste aparelho? O progresso daqui continua salvo.')) return;
    sync = null; localStorage.removeItem(CHAVE_SYNC); pintarSync();
  }
  // link para ligar no outro aparelho sem digitar o token (leva o token: mande só para você mesmo)
  async function linkDeParear() {
    if (!sync) return;
    const url = location.origin + location.pathname + '#sync=' + encodeURIComponent(sync.token) + '.' + (sync.gist || '');
    try {
      if (navigator.share) { await navigator.share({ title: 'Ligar a sincronização do mapa', url }); return; }
      await navigator.clipboard.writeText(url); aviso('Link copiado. Abra no outro aparelho (mande só para você).');
    } catch (e) { if (!e || e.name !== 'AbortError') prompt('Abra este link no outro aparelho:', url); }
  }
  function syncDoHash() {
    const m = /#sync=([^.]+)\.([0-9a-f]*)/i.exec(location.hash);
    if (!m) return false;
    history.replaceState(null, '', location.pathname);
    ligarSync(decodeURIComponent(m[1]), m[2] || null).then(() => aviso('Sincronização ligada neste aparelho.'));
    return true;
  }

  // ---------- backup ----------
  function baixarBackup() {
    const dados = { app: 'mapa-leonida', versao: 2, data: new Date().toISOString(), feitos: [...feitos], notas, favoritos: [...favs], marcadores: pinos, filtros: filtrosSalvos };
    const blob = new Blob([JSON.stringify(dados)], { type: 'application/json' });
    const a = document.createElement('a');
    const hoje = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(blob);
    a.download = `leonida-progresso-${hoje}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    aviso('Backup baixado.');
  }

  async function restaurarBackup(arquivo) {
    try {
      const j = JSON.parse(await arquivo.text());
      const lista = Array.isArray(j) ? j : j.feitos;
      if (!Array.isArray(lista)) throw new Error();
      const novos = lista.map(Number).filter(guardar);
      if (!confirm(`Trocar o progresso deste aparelho (${feitos.size} feitos) pelo do backup (${novos.length} feitos)?`)) return;
      feitos = new Set(novos);
      if (!Array.isArray(j)) {
        if (j.notas) notas = j.notas;
        if (j.favoritos) favs = new Set(j.favoritos);
        if (j.marcadores) pinos = j.marcadores;
        if (j.filtros) filtrosSalvos = j.filtros;
        salvarMeus(); desenharPinos(); pintarMeus();
      }
      salvarFeitos();
      aplicarTudo();
      aviso(`Backup restaurado: ${novos.length} locais feitos.`);
    } catch {
      aviso('Esse arquivo não é um backup do mapa.');
    }
  }

  // link do progresso: ids em ordem, guardando só a diferença para o anterior, em base 36
  function codificar(ids) {
    let ant = 0;
    return [...ids].sort((a, b) => a - b).map((id) => { const d = id - ant; ant = id; return d.toString(36); }).join('.');
  }
  function linkDoProgresso() {
    return location.origin + location.pathname + '#p=' + codificar(feitos);
  }
  // aceita o link inteiro ou só o pedaço "#p=..."; soma ao que já está marcado, não apaga nada
  function importarDeTexto(txt) {
    const m = /[#&]p=([0-9a-z.]+)/i.exec(txt || '');
    if (!m) return false;
    let ant = 0;
    const ids = m[1].split('.').filter(Boolean).map((s) => (ant += parseInt(s, 36)))
      .filter(guardar);
    if (location.hash.includes('p=')) history.replaceState(null, '', location.pathname);
    const antes = feitos.size;
    ids.forEach((id) => feitos.add(id));
    salvarFeitos();
    aplicarTudo();
    const novos = feitos.size - antes;
    aviso(novos ? `Progresso importado: ${novos} marcaç${novos > 1 ? 'ões novas' : 'ão nova'}.` : 'Esse progresso já estava todo marcado aqui.');
    return true;
  }
  async function enviarLink() {
    const url = linkDoProgresso();
    try {
      if (navigator.share) { await navigator.share({ title: 'Meu progresso no mapa', url }); return; }
      await navigator.clipboard.writeText(url);
      aviso('Link copiado. Abra ele no outro aparelho.');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      prompt('Copie este link e abra no outro aparelho:', url);
    }
  }
  function colarLink() {
    const txt = prompt('Cole aqui o link do progresso:');
    if (txt === null) return;
    if (!importarDeTexto(txt)) aviso('Esse texto não é um link de progresso do mapa.');
  }

  function aplicarTudo() {
    D.locais.forEach((l) => l._m.setStyle(estilo(l)));
    desenharPontos();
    pintarFiltros();
    atualizarProgresso();
    if (atual) pintarBotaoFeito();
  }

  let tAviso;
  function aviso(msg) {
    const a = $('#aviso');
    a.textContent = msg;
    a.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { a.hidden = true; }, 3200);
  }

  // link #so-ID: mostra só aquela categoria
  function verSo(id) { if (rota) sairDaRota(); if (atual) fecharCartao(); soCategoria(id); }
  function soDoHash() {
    const m = location.hash.match(/^#so-(\d+)$/);
    if (!m || !catPorId.has(+m[1])) return false;
    verSo(+m[1]); return true;
  }
  function abrirDoHash() {
    const id = +location.hash.slice(1);
    if (id && porId.has(id)) abrir(id);
  }

  // ---------- eventos ----------
  function ligarEventos() {
    $('#cartao-fotos').addEventListener('click', (e) => { const b = e.target.closest('[data-foto]'); if (b) abrirVisor(+b.dataset.foto); });
    $('#cartao-abas').addEventListener('click', (e) => { const b = e.target.closest('[data-aba]'); if (b && atual) { aba = +b.dataset.aba; pintarAbas(atual); } });
    $('#btn-visual').addEventListener('click', () => { if (atual) window.VISUAL.abrir({ ponto: atual.id, quem: atual.abas ? (aba ? 'J' : 'L') : null }); });
    $('#btn-seq').addEventListener('click', () => { if (atual && atual.seq) window.GUIA.abrir('segredos', atual.seq[0]); });
    window.MAPA = { feito: (id) => feitos.has(id), alternar: (id) => { const l = porId.get(id); if (l) { alternarFeito(l); if (atual === l) pintarBotaoFeito(); } return feitos.has(id); }, contar: (cats) => D.locais.filter((l) => cats.includes(l.c) && feitos.has(l.id)).length, conjuntos: (cats) => cats.filter((c) => { const ls = locaisPorCat.get(c); return ls.length && ls.every((l) => feitos.has(l.id)); }).length, so: verSo, soCem: verCem, rota: async (id) => { const r = (await carregarRotas()).find((x) => x.id === id); if (r) iniciarRota(r); }, mini, local: (id) => { const l = porId.get(id); return l ? { t: l.t, bairro: l.r ? D.regioes[l.r] : '' } : null; }, abrir: (id, w) => { abrir(id); if (atual && atual.abas && w === 'J') { aba = 1; pintarAbas(atual); } } };
    $('#visor-fechar').addEventListener('click', fecharVisor);
    $('#visor-fotos').addEventListener('click', (e) => { if (e.target === e.currentTarget) fecharVisor(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#visor').hidden) { e.stopImmediatePropagation(); fecharVisor(); } }, true);
    $('#btn-feito').addEventListener('click', () => { if (atual) { alternarFeito(atual); pintarBotaoFeito(); } });
    $('#btn-so').addEventListener('click', () => {
      if (!atual) return;
      if (so && so.c === atual.c) sairDoSo(); else soCategoria(atual.c);
    });
    $('#so-sair').addEventListener('click', sairDoSo);
    $('#btn-fav').addEventListener('click', () => { if (atual) alternarFav(atual); });
    $('#btn-nota').addEventListener('click', () => { const ta = $('#cartao-nota'); ta.hidden = false; ta.focus(); });
    $('#cartao-nota').addEventListener('input', mudouNota);
    $('#btn-pino-nome').addEventListener('click', () => {
      if (!pinoAtual) return;
      const t = prompt('Novo nome:', pinoAtual.t);
      if (t === null || !t.trim()) return;
      pinoAtual.t = t.trim().slice(0, 80); $('#cartao-titulo').textContent = pinoAtual.t;
      salvarMeus(); pintarMeus();
    });
    $('#btn-pino-apagar').addEventListener('click', () => {
      if (!pinoAtual || !confirm(`Apagar o marcador "${pinoAtual.t}"?`)) return;
      pinos = pinos.filter((p) => p !== pinoAtual);
      salvarMeus(); fecharCartao(); desenharPinos(); pintarMeus(); aviso('Marcador apagado.');
    });
    $('[data-painel="meus"]').addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('#salvar-filtro')) { salvarFiltro(); return; }
      if (t.closest('#pino-centro')) { novoPino(mapa.getCenter()); return; }
      if (t.closest('#limpar-novos')) { limparNovidades(); return; }
      const f = t.closest('[data-filtro]'); if (f) { usarFiltro(+f.dataset.filtro); return; }
      const x = t.closest('[data-filtro-x]');
      if (x) { const i = +x.dataset.filtroX; if (confirm(`Apagar o filtro "${filtrosSalvos[i].n}"?`)) { filtrosSalvos.splice(i, 1); salvarMeus(); pintarMeus(); } return; }
      const m = t.closest('[data-pino]'); if (m) { abrirPino(m.dataset.pino); return; }
      const ir = t.closest('[data-ir]'); if (ir) abrir(+ir.dataset.ir);
    });
    $('#ver-ruas').checked = verRuas;
    $('#ver-ruas').addEventListener('change', (e) => { verRuas = e.target.checked; gravar(CHAVE_VER_RUAS, verRuas); if (!verRuas && camadaCaminho) { camadaCaminho.remove(); camadaCaminho = null; } else if (verRuas) carregarRuas().catch(() => {}); });
    $('#btn-link').addEventListener('click', async () => {
      if (!atual) return;
      const url = location.origin + location.pathname + '#' + atual.id;
      try { await navigator.clipboard.writeText(url); aviso('Link do ponto copiado.'); } catch { prompt('Copie o link:', url); }
    });
    $('#ver-pinos').addEventListener('change', (e) => { verPinos = e.target.checked; gravar(CHAVE_VER_PINOS, verPinos); desenharPinos(); });
    $('#rota-prox').addEventListener('click', () => irNaRota(1));
    $('#rota-ant').addEventListener('click', () => irNaRota(-1));
    $('#rota-sair').addEventListener('click', () => { sairDaRota(); aviso('Saiu da rota.'); });
    document.addEventListener('click', (e) => {
      const p = e.target.closest('[data-rota-passo]');
      if (p) { irNaRota(+p.dataset.rotaPasso); return; }
      const b = e.target.closest('[data-rota]');
      if (!b || !ROTAS) return;
      const r = ROTAS.find((x) => x.id === b.dataset.rota);
      if (r) iniciarRota(r);
    });
    $('#lista-progresso').addEventListener('click', (e) => {
      const s = e.target.closest('[data-so]');
      if (s) { soCategoria(+s.dataset.so); return; }
      const b = e.target.closest('[data-bairro]');
      if (b) irParaBairro(+b.dataset.bairro);
    });
    document.querySelectorAll('.seg').forEach((b) => b.addEventListener('click', () => {
      vista = b.dataset.vista;
      gravar(CHAVE_VISTA, vista);
      atualizarProgresso();
    }));
    $('#fechar-cartao').addEventListener('click', fecharCartao);
    $('#cartao-desc').addEventListener('click', (e) => {
      const s = e.target.closest('.spoiler');
      if (s) { s.classList.add('visto'); s.removeAttribute('aria-label'); return; }
      const a = e.target.closest('[data-ir]');
      if (a) { e.preventDefault(); abrir(+a.dataset.ir); }
    });
    mapa.on('zoomend', mostrarRotulos);
    $('#ver-bairros').checked = verBairros;
    $('#ver-bairros').addEventListener('change', (e) => { verBairros = e.target.checked; gravar(CHAVE_BAIRROS, verBairros); bairroSel = null; desenharBairros(); if (verBairros) aviso('Toque num bairro para ver o progresso dele.'); });
    mapa.on('click', (e) => { if (atual || pinoAtual) fecharCartao(); else if (verBairros) tocarBairro(e.latlng); $('#resultados').hidden = true; });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('#resultados').hidden) { $('#resultados').hidden = true; return; }
      if (atual || pinoAtual) fecharCartao(); else fecharGaveta();
    });

    const busca = $('#busca');
    let tBusca;
    busca.addEventListener('input', () => { clearTimeout(tBusca); tBusca = setTimeout(() => buscar(busca.value), 120); });
    busca.addEventListener('focus', () => { buscar(busca.value); fecharGaveta(); });
    busca.addEventListener('blur', () => setTimeout(() => { if (!busca.value && document.activeElement !== busca) { $('#resultados').hidden = true; } }, 200));
    $('#limpar-busca').addEventListener('click', () => { busca.value = ''; buscar(''); busca.focus(); });
    $('#resultados').addEventListener('click', (e) => {
      const m = e.target.closest('[data-pino]');
      if (m) { $('#resultados').hidden = true; busca.blur(); abrirPino(m.dataset.pino); return; }
      const sug = e.target.closest('[data-sug]');
      if (sug) { busca.value = sug.dataset.sug; buscar(busca.value); return; }
      const cat = e.target.closest('[data-cats]'), gui = e.target.closest('[data-guia]');
      if (cat || gui) {
        busca.value = ''; busca.blur(); $('#limpar-busca').hidden = true; $('#resultados').hidden = true;
        if (cat) verCats(cat.dataset.cats.split(',').map(Number), cat.dataset.nome); else window.GUIA.abrir(gui.dataset.guia, gui.dataset.sub);
        return;
      }
      const b = e.target.closest('[data-ir]');
      if (!b) return;
      $('#resultados').hidden = true;
      busca.blur();
      abrir(+b.dataset.ir);
    });

    $('#btn-dia').addEventListener('click', () => trocarModo(modo === 'Day' ? 'Night' : 'Day'));

    $('#alca').addEventListener('click', () => {
      const g = $('#gaveta'), abre = !g.classList.contains('aberta');
      g.classList.toggle('aberta', abre);
      $('#alca').setAttribute('aria-expanded', String(abre));
      if (abre && atual) fecharCartao();
    });
    document.querySelectorAll('.aba').forEach((a) => a.addEventListener('click', () => {
      if (a.dataset.aba === 'trofeus') { fecharGaveta(); window.GUIA.abrir('trofeus'); return; }
      trocarAba(a.dataset.aba);
      $('#gaveta').classList.add('aberta');
      $('#alca').setAttribute('aria-expanded', 'true');
    }));
    $('#progresso-mini').addEventListener('click', () => {
      trocarAba('progresso');
      $('#gaveta').classList.add('aberta');
      if (atual) fecharCartao();
    });

    $('#lista-grupos').addEventListener('click', (e) => {
      const sc = e.target.closest('.secao-cab');
      if (sc) {
        const id = +sc.parentElement.dataset.s, abre = fechadas.has(id);
        abre ? fechadas.delete(id) : fechadas.add(id);
        sc.setAttribute('aria-expanded', String(abre));
        sc.nextElementSibling.hidden = !abre;
        gravar(CHAVE_FECHADAS, [...fechadas]);
        return;
      }
      const c = e.target.closest('.cat');
      if (c) { largarSo(); const id = +c.dataset.c; ocultas.has(id) ? ocultas.delete(id) : ocultas.add(id); mudouFiltro(); return; }
      const g = e.target.closest('.grupo-alt');
      if (g) {
        const cats = D.categorias.filter((x) => x.g === +g.dataset.g);
        const todas = cats.every((x) => !ocultas.has(x.id));
        largarSo();
        cats.forEach((x) => (todas ? ocultas.add(x.id) : ocultas.delete(x.id)));
        mudouFiltro();
      }
    });
    $('#mostrar-tudo').addEventListener('click', () => { largarSo(); ocultas.clear(); mudouFiltro(); });
    $('#esconder-tudo').addEventListener('click', () => { largarSo(); D.categorias.forEach((c) => ocultas.add(c.id)); mudouFiltro(); });
    $('#esconder-feitos').addEventListener('change', (e) => {
      esconderFeitos = e.target.checked;
      gravar(CHAVE_ESC_FEITOS, esconderFeitos);
      desenharPontos();
    });

    $('#btn-nuvem').addEventListener('click', botaoNuvem);
    $('#baixar-backup').addEventListener('click', baixarBackup);
    $('#enviar-link').addEventListener('click', enviarLink);
    $('#sync-ligar').addEventListener('click', () => ligarSync($('#sync-token').value));
    $('#sync-agora').addEventListener('click', () => sincronizar(true));
    $('#sync-desligar').addEventListener('click', desligarSync);
    $('#sync-parear').addEventListener('click', linkDeParear);
    $('#colar-link').addEventListener('click', colarLink);
    $('#arquivo-backup').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (f) restaurarBackup(f);
      e.target.value = '';
    });
    $('#zerar').addEventListener('click', () => {
      if (!feitos.size) { aviso('Ainda não tem nada marcado.'); return; }
      if (!confirm(`Apagar as ${feitos.size} marcações deste aparelho? Não dá para desfazer sem um backup.`)) return;
      feitos.clear();
      salvarFeitos();
      aplicarTudo();
      aviso('Progresso apagado.');
    });

    window.addEventListener('hashchange', () => { if (!syncDoHash() && !soDoHash()) abrirDoHash(); });
  }

  // trocou Xbox/PlayStation: redesenha o cartão aberto
  window.addEventListener('botoes', () => { if (atual) { const sc = $('#cartao').scrollTop; pintarAbas(atual); $('#cartao').scrollTop = sc; } });

  // spoiler: caixinha borrada; o toque revela (vale no cartão e no guia)
  const verSpoiler = (e) => {
    const s = e.target.closest && e.target.closest('.spoiler:not(.visto)');
    if (!s) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); e.stopPropagation();
    s.classList.add('visto'); s.removeAttribute('role'); s.removeAttribute('tabindex'); s.removeAttribute('aria-label');
  };
  document.addEventListener('click', verSpoiler, true);
  document.addEventListener('keydown', verSpoiler, true);

  iniciar().catch((e) => {
    console.error(e);
    document.body.insertAdjacentHTML('beforeend', '<div class="aviso">Não deu para carregar os dados do mapa. Confira a internet e abra de novo.</div>');
  });

  // botão "Instalar no celular": usa o pedido do Chrome quando existe; senão mostra o passo a passo
  let pedidoInstalar = null;
  const btnInst = document.getElementById('instalar');
  const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (btnInst && !instalado()) btnInst.hidden = false;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; if (btnInst) btnInst.hidden = false; });
  window.addEventListener('appinstalled', () => { if (btnInst) btnInst.hidden = true; });
  function ajudaInstalar() {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua);
    const naoChrome = /SamsungBrowser|FBAN|FBAV|Instagram|wv\)|; wv/.test(ua);
    let passos;
    if (ios) passos = '<li>Abra este site no <b>Safari</b>.</li><li>Toque no botão de compartilhar (quadrado com seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li>';
    else if (naoChrome) passos = '<li>Você está num navegador que não instala apps. Toque nos <b>3 pontinhos</b> e escolha <b>Abrir no Chrome</b> (ou copie o link e cole no Chrome).</li><li>No Chrome, toque nos <b>3 pontinhos ⋮</b> e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li>';
    else passos = '<li>Toque nos <b>3 pontinhos ⋮</b> no canto de cima do Chrome.</li><li>Escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b> &gt; <b>Instalar</b>).</li><li>Se não aparecer, recarregue a página e espere uns segundos.</li>';
    let box = document.getElementById('ajuda-instalar');
    if (!box) { box = document.createElement('div'); box.id = 'ajuda-instalar'; box.className = 'ajuda-instalar'; document.body.appendChild(box); }
    const direto = pedidoInstalar ? '<button type="button" class="ajuda-ja">Instalar agora</button><p class="ajuda-ou">Se não abrir nada, faça assim:</p>' : '';
    box.innerHTML = `<div class="ajuda-card"><h3>Instalar o Mapa GTA 6</h3>${direto}<ol>${passos}</ol><button type="button" class="ajuda-ok">Entendi</button></div>`;
    box.hidden = false;
    box.querySelector('.ajuda-ok').onclick = () => { box.hidden = true; };
    box.onclick = (e) => { if (e.target === box) box.hidden = true; };
    const ja = box.querySelector('.ajuda-ja');
    if (ja) ja.onclick = async () => {
      if (!pedidoInstalar) return;
      try { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice; pedidoInstalar = null; if (r && r.outcome === 'accepted') { box.hidden = true; btnInst.hidden = true; } else ja.remove(); } catch (e) { pedidoInstalar = null; ja.remove(); }
    };
  }
  // o toque sempre mostra a janelinha (antes, quando o Chrome não abria o pedido, parecia que nada acontecia)
  btnInst?.addEventListener('click', ajudaInstalar);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
      // tira o app velho que ficou guardado no endereço antigo
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => { if (new URL(r.scope).pathname !== new URL('./', location).pathname) r.unregister(); })).catch(() => {});
    });
  }
})();
