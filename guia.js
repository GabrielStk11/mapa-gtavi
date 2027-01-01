// Guia de Leonida: tela cheia com uma aba por tema (dados em guia.json).
(() => {
  const $ = (s) => document.querySelector(s);
  const CHAVE = 'gta6:' + location.pathname.replace(/[^/]*$/, '') + ':guia-aba';
  const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
  const gravar = (v) => { try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento */ } };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (s) => esc(s)
    .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler" role="button" tabindex="0" aria-label="Spoiler escondido. Toque para ver">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    ;
  const fmtB = (s) => window.BOTOES.trocarCodigos(fmt(s));
  const num = (v) => String(v).replace('.', ',');
  const corVar = (c) => (c ? ` style="--c:${esc(c)}"` : '');

  let dados = null, carregando = null, atual = null, voltarFoco = null;
  // itens marcados no guia (desafios): ficam só neste aparelho, separados do progresso do mapa
  const CHAVE_CHECK = 'gta6:' + location.pathname.replace(/[^/]*$/, '') + ':guia-feitos';
  let marcados = new Set();
  try { marcados = new Set(JSON.parse(localStorage.getItem(CHAVE_CHECK) || '[]')); } catch { /* sem armazenamento */ }
  const salvarMarcados = () => { try { localStorage.setItem(CHAVE_CHECK, JSON.stringify([...marcados])); } catch { /* sem armazenamento */ } };

  function carregar() {
    if (dados) return Promise.resolve(dados);
    if (!carregando) {
      carregando = fetch('guia.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((d) => (dados = d))
        .catch((e) => { carregando = null; throw e; });
    }
    return carregando;
  }

  const CHAVE_CEM = CHAVE.replace('guia-aba', 'cem');
  const lerCem = () => { try { return JSON.parse(localStorage.getItem(CHAVE_CEM) || '{}'); } catch { return {}; } };
  const contaPre = (pre) => [...marcados].filter((k) => k.startsWith(pre)).length;
  const autoCem = (i) => { const M = window.MAPA_PRONTO && window.MAPA; return i.k === 'desafios' ? contaPre('des-') : !M ? 0 : i.conj ? M.conjuntos(i.conj) : i.c.length ? M.contar(i.c) : 0; };
  const valorCem = (i) => Math.max(lerCem()[i.k] || 0, autoCem(i));
  const fmtN = (n, u) => (u || '') + n.toLocaleString('pt-BR');
  function mudarCem(k, passo) {
    const i = dados.topicos.find((t) => t.id === 'cem').blocos[0].grupos.flatMap((g) => g[1]).find((x) => x.k === k), auto = autoCem(i);
    let v = valorCem(i);
    if (passo) v += passo * (i.u ? 10000 : 1);
    else { const s = prompt(`${i.n}: quanto você já tem?`, v); if (s === null) return; v = parseInt(s.replace(/\D/g, ''), 10); if (Number.isNaN(v)) return; }
    if (v < auto) { alert(`Você tem ${auto} marcados no ${k === 'desafios' ? 'guia' : 'mapa'}. Para baixar, desmarque lá.`); v = auto; }
    const c = lerCem(); c[k] = Math.max(0, i.t ? Math.min(i.t, v) : v);
    try { localStorage.setItem(CHAVE_CEM, JSON.stringify(c)); } catch { /* sem armazenamento */ }
    repintar();
  }
  let verTrofeus = 'faltam', seqAberta = '';
  const PINO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/></svg>';
  const GRAU = { platina: 'Platina', ouro: 'Ouro', prata: 'Prata', bronze: 'Bronze' };
  // capas oficiais, vindas do site Gamer Guides (na ordem da lista do PS5)
  const CAPA = (n) => `https://www.gamerguides.com/assets/trophies/467/${49860 + n}.jpeg`;
  const METAL = { platina: ['#F4FBFF', '#A9C8E6', '#5F7FA6'], ouro: ['#FFF3B8', '#F2BE3A', '#A86A0C'], prata: ['#FFFFFF', '#BCC5D3', '#6F7A8C'], bronze: ['#FFD9B8', '#CB7B43', '#7A3D17'] };
  const TACAS = `<svg class="tacas-def" aria-hidden="true">${Object.entries(METAL).map(([g, c]) => `<linearGradient id="mt-${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><linearGradient id="mb-${g}" x1="0" x2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset=".35" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('')}</svg>`;
  const taca = (g) => `<svg class="taca" viewBox="0 0 48 48" aria-hidden="true"><path d="M13 10H6.500c-.5 8 3 13.500 10 15M35 10h6.500c.5 8-3 13.500-10 15" fill="none" stroke="url(#mb-${g})" stroke-width="3.400" stroke-linecap="round"/><path d="M12 5h24c.6 12-2.600 21.500-9.200 24.500V35h-5.600v-5.500C14.600 26.500 11.400 17 12 5z" fill="url(#mt-${g})"/><path d="M15.500 8c0 8 1.700 13.500 4.700 16.500" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/><path d="M17.500 35h13l2 4h-17z" fill="url(#mb-${g})"/><rect x="12.500" y="39" width="23" height="5" rx="1.600" fill="url(#mb-${g})"/>${g === 'platina' ? '<path d="m24.500 9.500 1.900 4 4.400.6-3.200 3 .8 4.400-3.900-2.100-3.900 2.100.8-4.400-3.200-3 4.400-.6z" fill="#fff" stroke="#5F7FA6" stroke-width=".8"/>' : ''}</svg>`;
  const abertos = new Set(), recemMexidos = new Set();
  let tDesfazer;
  function trocarTrofeu(k, sim) {
    if (sim) marcados.add(k); else marcados.delete(k);
    recemMexidos.add(k); salvarMarcados(); repintar();
  }
  function avisoDesfazer(txt, desfaz) {
    let a = $('#tro-aviso');
    if (!a) { a = document.createElement('div'); a.id = 'tro-aviso'; a.setAttribute('role', 'status'); $('#guia').append(a); }
    a.innerHTML = `<span>${esc(txt)}</span><button>Desfazer</button>`; a.hidden = false;
    a.querySelector('button').onclick = () => { desfaz(); a.hidden = true; };
    clearTimeout(tDesfazer); tDesfazer = setTimeout(() => { a.hidden = true; }, 8000);
  }
  function confirmarTrofeu(k) {
    const i = dados.topicos.find((t) => t.id === 'trofeus').blocos.find((b) => b.tipo === 'trofeus').itens.find((x) => `trofeus:${x.n}` === k), ja = marcados.has(k);
    const d = document.createElement('dialog');
    d.id = 'tro-conf'; d.setAttribute('aria-labelledby', 'tro-conf-t');
    d.innerHTML = `<span class="tro-capa">${taca(i.g)}<img src="${CAPA(i.n)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></span>
      <h3 id="tro-conf-t">${fmtB(i.t)}</h3><p>${ja ? 'Tirar este troféu dos conquistados?' : 'Você já ganhou este troféu no PS5?'}</p>
      <div><button class="btn btn-2" value="nao">${ja ? 'Deixar marcado' : 'Ainda não'}</button><button class="btn" value="sim">${ja ? 'Sim, desmarcar' : 'Sim, já ganhei'}</button></div>`;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b && e.target !== d) return;
      d.close();
      if (b && b.value === 'sim') { trocarTrofeu(k, !ja); avisoDesfazer(`${i.t}: ${ja ? 'desmarcado' : 'marcado'}`, () => trocarTrofeu(k, ja)); }
    });
    d.addEventListener('close', () => d.remove());
    $('#guia').append(d); d.showModal();
  }
  const RITMO = { rapido: 'Rápidos', medio: 'Médios', longo: 'Longos', solto: 'Outros' };
  const lerMarcados = () => { try { marcados = new Set(JSON.parse(localStorage.getItem(CHAVE_CHECK) || '[]')); } catch { /* sem armazenamento */ } };
  const BLOCOS_SOMA = () => R.soma(dados.topicos.find((t) => t.id === 'desafios').blocos.find((b) => b.tipo === 'soma'));
  function repintar() { const y = $('#guia-corpo').scrollTop; mostrar(atual); $('#guia-corpo').scrollTop = y; }
  // símbolos dos atributos
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ATR = {
    vida: svg('<path d="M12 21 3.6 12.6a5.4 5.4 0 0 1 7.6-7.7l.8.8.8-.8a5.4 5.4 0 0 1 7.6 7.7z"/>'),
    folego: svg('<path d="M13.5 2 4.5 13.5H11L9.8 22l9.7-12H13z"/>'),
    foco: svg('<path fill-rule="evenodd" d="M12 5C6.5 5 2.6 9.300 1.5 12c1.100 2.700 5 7 10.5 7s9.400-4.300 10.500-7C21.400 9.300 17.5 5 12 5zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>'),
    forca: svg('<path d="M2 10h2V7h3v4h10V7h3v3h2v4h-2v3h-3v-4H7v4H4v-3H2z"/>'),
    trofeu: svg('<path d="M7 3h10v2h4v3a5 5 0 0 1-4.6 5A5.5 5.5 0 0 1 13 15.4V18h4v3H7v-3h4v-2.6A5.5 5.5 0 0 1 7.6 13 5 5 0 0 1 3 8V5h4zm0 4H5v1a3 3 0 0 0 2 2.8zm10 0v3.800A3 3 0 0 0 19 8V7z"/>'),
    todos: svg('<path d="m12 2 2.900 6.6 7.100.700-5.400 4.700 1.6 7L12 17.300 5.800 21l1.600-7L2 9.300l7.100-.7z"/>'),
  };

  // ---------- blocos ----------
  const BARRAS = ['Dano', 'Precisão', 'Manejo', 'Alcance'];
  const nota = (n) => (n ? `<p class="g-nota">${fmtB(n)}</p>` : '');
  // ícone do jogo (recortado das imagens do guia); é enfeite, o nome vem escrito ao lado
  const ico = (i, cls = '') => (i.ico ? `<img class="g-ico${cls}" src="icones-guia/${esc(i.ico)}.png" alt="" width="40" height="40" loading="lazy" decoding="async">` : '');
  const cab = (i, txt, extra = '') => (i.ico
    ? `<h3 class="g-cab${extra}">${ico(i)}<span>${fmtB(txt)}</span></h3>`
    : `<h3${extra ? ` class="${extra.trim()}"` : ''}>${fmtB(txt)}</h3>`);

  const R = {
    escala: (b) => `<ol class="g-escala">${b.itens.map((i) => `
      <li class="g-degrau${i.vazado ? ' vazado' : ''}${i.ico ? ' com-ico' : ''}"${corVar(i.cor)}>
        ${i.ico ? ico(i, ' g-ico-no') : '<span class="g-no" aria-hidden="true"></span>'}
        <div>
          <h3>${fmtB(i.nome)}</h3>
          ${i.orig ? `<p class="g-orig">${fmtB(i.orig)}</p>` : ''}
          <p>${fmtB(i.texto)}</p>
          ${nota(i.nota)}
        </div>
      </li>`).join('')}</ol>`,

    linhas: (b) => `<div class="g-linhas">${b.itens.map((i) => `
      <section class="g-linha"${corVar(i.cor)}>
        ${cab(i, i.nome)}
        ${i.sub ? `<p class="g-sub">${fmtB(i.sub)}</p>` : ''}
        ${i.barras ? barras(i.barras) : ''}
        <p>${fmtB(i.texto)}</p>
        ${nota(i.nota)}
      </section>`).join('')}</div>`,

    titulo: (b) => `<h3 class="g-secao">${fmtB(b.txt)}</h3>${b.sub ? `<p class="g-secao-sub">${fmtB(b.sub)}</p>` : ''}`,

    'nota-barras': (b) => `<p class="g-legenda">${fmtB(b.txt)}</p>`,

    dicas: (b) => `<aside class="g-dicas" aria-label="Dicas"><h3>Dicas</h3><ul>${b.itens.map((i) => `
      <li><strong>${fmtB(i.t)}.</strong> ${fmtB(i.txt)}</li>`).join('')}</ul></aside>`,

    duas: (b) => `<div class="g-duas">${b.itens.map((i) => `
      <section class="g-caixa"${corVar(i.cor)}>${cab(i, i.t)}<p>${fmtB(i.txt)}</p></section>`).join('')}</div>`,

    degraus: (b) => `<h3 class="g-secao">${fmtB(b.titulo)}</h3><ol class="g-escada">${b.itens.map((i, n) => `
      <li style="--n:${n}"><span class="g-valor">${fmtB(i.valor)}</span><span>${fmtB(i.txt)}</span></li>`).join('')}</ol>${nota(b.nota)}`,

    ranking: (b) => `<ol class="g-ranking">${b.itens.map((i) => `
      <li>
        <div class="g-rank-cab"><h3>${fmtB(i.nome)}</h3><span class="g-rank-num">${num(i.valor)}</span></div>
        <div class="g-trilho" aria-hidden="true"><span style="width:${i.valor * 10}%"></span></div>
        <p class="g-sub">${fmtB(i.sub)}</p>
        ${nota(i.nota)}
      </li>`).join('')}</ol>`,

    tabela: (b) => `<dl class="g-tabela">${b.itens.map(([k, v]) => `<div><dt>${fmtB(k)}</dt><dd>${fmtB(v)}</dd></div>`).join('')}</dl>`,

    checks: (b) => {
      const feitos = b.itens.filter((_, n) => marcados.has(`${b.id}:${n}`)).length;
      return `<h3 class="g-secao">${fmtB(b.titulo)} <span class="g-conta" data-conta="${esc(b.id)}">${feitos}/${b.itens.length}</span></h3>
      <ul class="g-checks">${b.itens.map((i, n) => {
        const k = `${b.id}:${n}`;
        return `<li><label><input type="checkbox" data-k="${esc(k)}"${marcados.has(k) ? ' checked' : ''}>
          <span><strong>${fmtB(i.t)}</strong> ${fmtB(i.txt)}</span></label></li>`;
      }).join('')}</ul>${nota(b.nota)}`;
    },

    // contador dos 100%: vale o maior entre o que ele pôs à mão e o que está marcado no mapa
    cem: (b) => {
      let ok = 0, tot = 0;
      const corpo = b.grupos.map(([nome, itens]) => {
        const ls = itens.map((i) => { const v = valorCem(i), f = v >= i.p; tot++; if (f) ok++; return { i, v, f }; }).sort((x, y) => x.f - y.f);
        return `<h3 class="g-secao">${esc(nome)}</h3><div class="g-cem">${ls.map(({ i, v, f }) => `
          <div class="g-cem-l${f ? ' ok' : ''}"><div class="g-cem-t"><strong>${esc(i.n)}</strong><small>${f ? 'Pronto pros 100%! Não precisa fazer mais.' : `${i.t > i.p ? `São ${i.t}, mas <b>faça só ${i.p}</b>` : i.t > 1 ? `<b>Precisa de todos os ${i.t}</b>` : `Precisa de ${fmtN(i.p, i.u)}`}. Faltam ${fmtN(i.p - v, i.u)}.`}</small></div>
            <div class="g-cem-c"><button data-cem="${i.k}" data-d="-1" aria-label="Tirar de ${esc(i.n)}">−</button><button class="g-cem-v" data-cem="${i.k}" data-d="0" aria-label="Digitar ${esc(i.n)}"><b>${fmtN(v, i.u)}</b><span>de ${fmtN(i.p, i.u)}</span></button><button data-cem="${i.k}" data-d="1" aria-label="Somar em ${esc(i.n)}">+</button></div>
            <span class="g-trilho" aria-hidden="true"><span style="width:${Math.min(100, v / i.p * 100)}%"></span></span>
            ${i.nota && !f ? `<p>${fmtB(i.nota)}</p>` : ''}</div>`).join('')}</div>`;
      }).join('');
      return `<div class="g-tro-placar"><p><b>${ok}</b> de ${tot} exigências prontas</p><div class="g-trilho"><span style="width:${ok / tot * 100}%"></span></div><div class="g-mel-acoes"><button class="btn btn-2" data-cem-mapa>Ver no mapa só o que conta</button></div></div>${corpo}`;
    },

    soma: (b) => { const n = contaPre(b.pre); return `<div class="g-tro-placar" data-soma><p><b>${n}</b> de ${b.total} marcados</p><div class="g-trilho"><span style="width:${n / b.total * 100}%"></span></div><p class="g-so">São ${b.total}, mas faça só ${b.metas[b.metas.length - 1][0]}: já conta pros 100%.</p><p class="g-sub">${b.metas.map(([m, t]) => (n >= m ? `${t}: pronto` : `Faltam ${m - n} pro ${t}`)).join(' · ')}</p></div>`; },

    trofeus: (b) => {
      const tem = (i) => marcados.has(`${b.id}:${i.n}`), f = b.itens.filter(tem).length, tot = b.itens.length, pct = Math.floor(f / tot * 100);
      const recem = (i) => recemMexidos.has(`${b.id}:${i.n}`); // o que ele acabou de marcar fica na tela, não some
      const lista = b.itens.filter((i) => verTrofeus === 'todos' || recem(i) || (verTrofeus === 'feitos') === tem(i));
      let ritmo = '';
      const linha = (i) => {
        const ok = tem(i), k = `${b.id}:${i.n}`, p = i.g === 'platina' ? `${pct}%: ${f} de ${tot}` : i.p, m = !ok && p && /^(\d+)%(?:: (.+))?/.exec(p);
        let cab = '';
        if (verTrofeus === 'faltam' && (i.r || 'solto') !== ritmo) { ritmo = i.r || 'solto'; cab = `<h3 class="g-secao">${RITMO[ritmo]}</h3>`; }
        return `${cab}<details class="tro ${i.g}${ok ? ' feito' : ''}" data-tro-k="${esc(k)}"${abertos.has(k) ? ' open' : ''}>
          <summary><span class="tro-capa">${taca(i.g)}<img src="${CAPA(i.n)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="68" height="68" onerror="this.remove()">${ok ? '<i class="tro-ok" aria-hidden="true">✓</i>' : ''}</span>
            <span class="tro-txt"><strong>${fmtB(i.t)}</strong><span>${fmtB(i.req)}</span>${ok ? '<em>Conquistado</em>' : ''}
            ${m ? `<span class="tro-barra"><span class="g-trilho"><span style="width:${m[1]}%"></span></span><b>${m[1]}%</b></span>` : ''}</span>
            <span class="tro-grau">${taca(i.g)}<small>${GRAU[i.g]}</small></span></summary>
          <div class="tro-mais"><p class="tro-en">Em inglês: ${esc(i.en)}</p>
            ${m && m[2] ? `<p class="tro-onde">Você está em <b>${fmtB(m[2])}</b></p>` : ''}
            ${i.passos && !ok ? `<ol>${i.passos.map((x) => `<li><span>${fmtB(x)}</span></li>`).join('')}</ol>${nota(i.nota)}` : ''}
            <div class="g-mel-acoes">${ok ? '' : (i.b || []).map(([t, v]) => `<button class="btn btn-2" data-tro-ir="${esc(v)}">${esc(t)}</button>`).join('')}
              <button class="btn tro-marcar" data-tro="${esc(k)}">${ok ? 'Desmarcar' : 'Já ganhei este troféu'}</button></div></div>
        </details>`;
      };
      const conta = ['platina', 'ouro', 'prata', 'bronze'].map((g) => { const x = b.itens.filter((i) => i.g === g); return `<li>${taca(g)}<b>${x.filter(tem).length}<small>/${x.length}</small></b><span>${GRAU[g]}</span></li>`; }).join('');
      return `<div class="tro-placar"><div class="tro-total"><p><b>${f}</b> de ${tot} troféus</p><strong>${pct}%</strong></div>
        <div class="g-trilho"><span style="width:${f / tot * 100}%"></span></div><ul>${conta}</ul></div>
        <div class="tro-filtro" role="group" aria-label="Mostrar">${[['faltam', `Faltam ${tot - f}`], ['feitos', `Já tenho ${f}`], ['todos', 'Todos']].map(([v, t]) => `<button data-tro-ver="${v}" aria-pressed="${verTrofeus === v}">${t}</button>`).join('')}</div>
      <div class="tros">${lista.map(linha).join('') || '<p class="g-resumo">Nada por aqui.</p>'}</div>`;
    },

    // easter eggs com ordem certa: cada passo tem caixinha e, quando dá, botão do mapa
    seqs: (b) => `<div class="seqs">${b.itens.map((s) => {
      const k = (n) => `seq-${s.id}:${n}`, f = s.passos.filter((_, n) => marcados.has(k(n))).length, t = s.passos.length, prox = s.passos.findIndex((_, n) => !marcados.has(k(n)));
      return `<details class="seq${f === t ? ' feito' : ''}" data-seq="${s.id}"${seqAberta === s.id ? ' open' : ''}>
        <summary><span class="seq-ic" aria-hidden="true">${s.icone}</span><span class="seq-txt"><strong>${esc(s.nome)}</strong><span>${fmtB(s.premio)}</span></span><b class="seq-n">${f === t ? '✓' : `${f}/${t}`}</b></summary>
        ${s.quando ? `<p class="seq-quando">${fmtB(s.quando)}</p>` : ''}
        <ol>${s.passos.map((p, n) => `<li class="${marcados.has(k(n)) ? 'ok' : n === prox ? 'prox' : ''}"><label><input type="checkbox" data-seq-k="${k(n)}"${marcados.has(k(n)) ? ' checked' : ''} aria-label="Passo ${n + 1} feito"><span class="seq-passo"><i>${n + 1}</i>${fmtB(p.txt)}</span></label>${p.ir ? `<button class="seq-ir" data-tro-ir="${esc(p.ir)}">${PINO}${esc(p.rot)}</button>` : ''}</li>`).join('')}</ol>
        ${nota(s.nota)}</details>`;
    }).join('')}</div>`,

    passos: (b) => `<ol class="g-passos">${b.itens.map((i) => `
      <li>
        ${cab(i, i.nome)}
        <p>${fmtB(i.texto)}</p>
        ${i.extra ? `<div class="g-extra"><h4>${fmtB(i.extra.nome)}</h4><p class="g-sub">${fmtB(i.extra.sub)}</p><p>${fmtB(i.extra.texto)}</p></div>` : ''}
      </li>`).join('')}</ol>`,

    melhorias: (b) => `<div class="g-mels">${b.itens.map((i, n) => {
      const M = window.MAPA_PRONTO && window.MAPA, feito = i.marca && M && M.feito(i.marca), ics = i.stats.map((k) => ATR[k]).join('');
      return `<article class="g-mel${feito ? ' feito' : ''}" style="--c:${esc(i.cor)}">
        ${i.foto ? `<img class="g-mel-foto" src="${esc(i.foto)}" alt="" loading="lazy" decoding="async" width="960" height="540">` : ''}
        <div class="g-mel-corpo">
          <p class="g-mel-topo"><span class="g-mel-rot">${ics}${fmtB(i.rotulo)}</span><span class="g-mel-n">${String(n + 1).padStart(2, '0')}/${b.itens.length}</span></p>
          <h3>${fmtB(i.nome)}</h3>
          <div class="g-mel-meio">
            <ol>${i.passos.map((p) => `<li><span>${fmtB(p)}</span></li>`).join('')}</ol>
            <button class="g-mel-mapa" data-ir="${i.pins[0][0]}"><span class="g-mel-mini">${M ? M.mini(i.pins[0][0]) : ''}<i>${i.stats.length > 1 ? ATR.todos : ATR[i.stats[0]]}</i></span><b>${esc(i.pins[0][1])}</b></button>
          </div>
          <dl>${i.chips.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          ${nota(i.nota)}
          <div class="g-mel-acoes">${i.pins.map(([id, t]) => `<button class="btn btn-2" data-ir="${id}">${i.pins.length > 1 ? esc(t) : 'Ver no mapa'}</button>`).join('')}
          ${i.marca ? `<button class="btn g-mel-feito" data-mel="${i.marca}" aria-pressed="${!!feito}">${feito ? 'Feito' : 'Marcar feito'}</button>` : ''}</div>
        </div></article>`;
    }).join('')}</div>`,
  };

  function barras(vals) {
    return `<dl class="g-barras">${vals.map((v, n) => `
      <div><dt>${BARRAS[n]}</dt><dd><span class="g-trilho"><span style="width:${v * 10}%"></span></span><b>${num(v)}</b></dd></div>`).join('')}</dl>`;
  }

  // ---------- tela ----------
  function montarAbas() {
    $('#guia-abas').innerHTML = dados.topicos.map((t) => `
      <button role="tab" class="g-aba" id="g-aba-${t.id}" data-t="${t.id}" aria-controls="guia-corpo" aria-selected="false" tabindex="-1">${esc(t.aba)}</button>`).join('');
  }

  function mostrar(id, focar) {
    const t = dados.topicos.find((x) => x.id === id) || dados.topicos[0];
    atual = t.id;
    gravar(t.id);
    document.querySelectorAll('.g-aba').forEach((b) => {
      const sim = b.dataset.t === t.id;
      b.setAttribute('aria-selected', String(sim));
      b.tabIndex = sim ? 0 : -1;
      if (sim) {
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        if (focar) b.focus();
      }
    });
    const corpo = $('#guia-corpo');
    corpo.setAttribute('aria-labelledby', 'g-aba-' + t.id);
    corpo.innerHTML = `
      <h2 class="g-titulo">${fmtB(t.titulo)}</h2>
      <p class="g-resumo">${fmtB(t.resumo)}</p>
      ${t.blocos.map((b) => (R[b.tipo] ? R[b.tipo](b) : '')).join('')}
      <p class="g-credito">${fmtB(t.credito || dados.credito).replace(/ ?Botões do controle de Xbox\.?/, '')} Botões no layout de ${window.BOTOES.nome()} (troque no topo do guia).</p>`;
    corpo.scrollTop = 0;
  }

  async function abrir() {
    const g = $('#guia');
    voltarFoco = document.activeElement;
    g.hidden = false; recemMexidos.clear();
    $('#guia-botoes').innerHTML = window.BOTOES.seletor();
    document.body.classList.add('guia-aberto');
    try {
      await carregar();
      if (!$('#guia-abas').children.length) montarAbas();
      mostrar(atual || ler(), true);
    } catch (e) {
      console.error(e);
      $('#guia-corpo').innerHTML = '<p class="g-resumo">Não deu para carregar o guia. Confira a internet e tente de novo.</p>';
      $('#guia-fechar').focus();
    }
  }

  function irSeq() { const d = document.querySelector('.seq[open]'); if (d) d.scrollIntoView({ block: 'start' }); }

  function fechar() {
    $('#guia').hidden = true;
    document.body.classList.remove('guia-aberto');
    if (voltarFoco && voltarFoco.focus) voltarFoco.focus();
  }

  function ligar() {
    $('#btn-guia').addEventListener('click', abrir);
    $('#guia').insertAdjacentHTML('beforeend', TACAS);
    $('#btn-trofeus').addEventListener('click', () => { atual = 'trofeus'; abrir(); });
    $('#guia-fechar').addEventListener('click', fechar);
    $('#guia-abas').addEventListener('click', (e) => {
      const b = e.target.closest('.g-aba');
      if (b) mostrar(b.dataset.t);
    });
    $('#guia-corpo').addEventListener('click', (e) => {
      const cem = e.target.closest('[data-cem]');
      if (cem) { mudarCem(cem.dataset.cem, +cem.dataset.d); return; }
      if (e.target.closest('[data-cem-mapa]') && window.MAPA_PRONTO) { fechar(); window.MAPA.soCem(); return; }
      const ver = e.target.closest('[data-tro-ver]');
      if (ver) { verTrofeus = ver.dataset.troVer; recemMexidos.clear(); repintar(); return; }
      const vai = e.target.closest('[data-tro-ir]');
      if (vai && window.MAPA_PRONTO) {
        const v = vai.dataset.troIr;
        if (v.startsWith('seq:')) { seqAberta = v.slice(4); mostrar('segredos'); irSeq(); return; }
        fechar();
        if (v.startsWith('so:')) window.MAPA.so(+v.slice(3)); else if (v.startsWith('rota:')) window.MAPA.rota(v.slice(5)); else window.MAPA.abrir(+v);
        return;
      }
      const tro = e.target.closest('[data-tro]');
      if (tro) { confirmarTrofeu(tro.dataset.tro); return; }
      const ir = e.target.closest('[data-ir]');
      if (ir) { fechar(); window.MAPA.abrir(+ir.dataset.ir); return; }
      const m = e.target.closest('[data-mel]');
      if (!m) return;
      const sim = window.MAPA.alternar(+m.dataset.mel);
      m.setAttribute('aria-pressed', String(sim));
      m.textContent = sim ? 'Feito' : 'Marcar feito';
      m.closest('.g-mel').classList.toggle('feito', sim);
    });
    $('#guia-corpo').addEventListener('toggle', (e) => {
      if (e.target.dataset && e.target.dataset.seq && e.target.isConnected) { if (e.target.open) { seqAberta = e.target.dataset.seq; document.querySelectorAll('.seq[open]').forEach((d) => { if (d !== e.target) d.open = false; }); } else if (seqAberta === e.target.dataset.seq) seqAberta = ''; return; }
      const k = e.target.dataset && e.target.dataset.troK;
      if (k && e.target.isConnected) { if (e.target.open) abertos.add(k); else abertos.delete(k); }
    }, true);
    $('#guia-corpo').addEventListener('change', (e) => {
      const sk = e.target.dataset && e.target.dataset.seqK;
      if (sk) { if (e.target.checked) marcados.add(sk); else marcados.delete(sk); salvarMarcados(); repintar(); return; }
      const k = e.target.dataset && e.target.dataset.k;
      if (!k) return;
      if (e.target.checked) marcados.add(k); else marcados.delete(k);
      salvarMarcados();
      const soma = document.querySelector('[data-soma]');
      if (soma) soma.outerHTML = BLOCOS_SOMA();
      const id = k.slice(0, k.lastIndexOf(':'));
      const conta = document.querySelector(`[data-conta="${id}"]`);
      if (conta) {
        const caixas = document.querySelectorAll(`input[data-k^="${id}:"]`);
        conta.textContent = `${[...caixas].filter((c) => c.checked).length}/${caixas.length}`;
      }
    });
    $('#guia-abas').addEventListener('keydown', (e) => {
      if (!dados || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const ids = dados.topicos.map((t) => t.id);
      let i = ids.indexOf(atual);
      if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
      else if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
      else i = e.key === 'Home' ? 0 : ids.length - 1;
      mostrar(ids[i], true);
    });
    // Escape fecha o guia antes de qualquer outra coisa do mapa
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#guia').hidden && !$('#tro-conf')) { e.stopImmediatePropagation(); fechar(); }
    }, true);
    if (/^#(trofeus|cem|desafios|segredos)$/.test(location.hash)) { atual = location.hash.slice(1); abrir(); } else if (location.hash === '#guia') abrir();
  }

  window.addEventListener('botoes', () => { if (dados && atual && !$('#guia').hidden) { const y = $('#guia-corpo').scrollTop; mostrar(atual); $('#guia-corpo').scrollTop = y; } });
  // guia aberto antes de o mapa carregar: refaz para entrar minimapa e o que já foi feito
  window.addEventListener('mapa-pronto', () => { lerMarcados(); if (dados && atual && !$('#guia').hidden) { const y = $('#guia-corpo').scrollTop; mostrar(atual); $('#guia-corpo').scrollTop = y; } });

  window.GUIA = {
    abrir: async (id, sub) => { atual = id || atual; if (sub) seqAberta = sub; await abrir(); if (sub) irSeq(); },
    // o que a busca do mapa acha no guia (troféus têm botão próprio)
    indice: async () => { const d = await carregar(); return d.topicos.filter((t) => t.id !== 'trofeus').map((t) => ({ guia: t.id, nome: t.aba })).concat(d.topicos.find((t) => t.id === 'segredos').blocos[0].itens.map((s) => ({ guia: 'segredos', sub: s.id, nome: s.nome, icone: s.icone }))); },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
