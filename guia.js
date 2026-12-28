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
  let verTrofeus = 'faltam';
  const GRAU = { platina: 'Platina', ouro: 'Ouro', prata: 'Prata', bronze: 'Bronze' };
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
      const tem = (i) => marcados.has(`${b.id}:${i.n}`), f = b.itens.filter(tem).length;
      const lista = b.itens.filter((i) => (verTrofeus === 'todos' ? true : verTrofeus === 'feitos' ? tem(i) : !tem(i)));
      let ritmo = '';
      const cartao = (i) => {
        const ok = tem(i), k = `${b.id}:${i.n}`;
        let cab = '';
        if (verTrofeus === 'faltam' && (i.r || 'solto') !== ritmo) { ritmo = i.r || 'solto'; cab = `<h3 class="g-secao">${RITMO[ritmo]}</h3>`; }
        return `${cab}<article class="g-tro ${i.g}${ok ? ' feito' : ''}">
          <div class="g-tro-cab">${ATR.trofeu}<div><h4>${fmtB(i.t)}</h4><p>${GRAU[i.g]} · ${esc(i.en)}</p></div></div>
          <p class="g-tro-req">${fmtB(i.req)}</p>
          ${!ok && i.p ? `<p class="g-tro-prog">Você está em <b>${fmtB(i.p)}</b></p>` : ''}
          ${i.passos && !ok ? `<ol>${i.passos.map((p) => `<li><span>${fmtB(p)}</span></li>`).join('')}</ol>${nota(i.nota)}` : ''}
          <div class="g-mel-acoes">${ok ? '' : (i.b || []).map(([t, v]) => `<button class="btn btn-2" data-tro-ir="${esc(v)}">${esc(t)}</button>`).join('')}
            <button class="btn g-mel-feito" data-tro="${esc(k)}" aria-pressed="${ok}">${ok ? 'Conquistado ✓' : 'Já peguei'}</button></div>
        </article>`;
      };
      return `<div class="g-tro-placar"><p><b>${f}</b> de ${b.itens.length} troféus</p><div class="g-trilho"><span style="width:${f / b.itens.length * 100}%"></span></div>
        <div class="g-tro-filtro" role="group" aria-label="Mostrar">${[['faltam', `Faltam ${b.itens.length - f}`], ['feitos', `Já tenho ${f}`], ['todos', 'Todos']].map(([v, t]) => `<button data-tro-ver="${v}" aria-pressed="${verTrofeus === v}">${t}</button>`).join('')}</div></div>
      <div class="g-tros">${lista.map(cartao).join('') || '<p class="g-resumo">Nada por aqui.</p>'}</div>`;
    },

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
    g.hidden = false;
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

  function fechar() {
    $('#guia').hidden = true;
    document.body.classList.remove('guia-aberto');
    if (voltarFoco && voltarFoco.focus) voltarFoco.focus();
  }

  function ligar() {
    $('#btn-guia').addEventListener('click', abrir);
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
      if (ver) { verTrofeus = ver.dataset.troVer; repintar(); return; }
      const vai = e.target.closest('[data-tro-ir]');
      if (vai && window.MAPA_PRONTO) {
        const v = vai.dataset.troIr; fechar();
        if (v.startsWith('so:')) window.MAPA.so(+v.slice(3)); else if (v.startsWith('rota:')) window.MAPA.rota(v.slice(5)); else window.MAPA.abrir(+v);
        return;
      }
      const tro = e.target.closest('[data-tro]');
      if (tro) {
        const k = tro.dataset.tro, nome = tro.closest('.g-tro').querySelector('h4').textContent;
        if (marcados.has(k)) { if (!confirm(`Desmarcar o troféu "${nome}"?`)) return; marcados.delete(k); } else marcados.add(k);
        salvarMarcados(); repintar(); return;
      }
      const ir = e.target.closest('[data-ir]');
      if (ir) { fechar(); window.MAPA.abrir(+ir.dataset.ir); return; }
      const m = e.target.closest('[data-mel]');
      if (!m) return;
      const sim = window.MAPA.alternar(+m.dataset.mel);
      m.setAttribute('aria-pressed', String(sim));
      m.textContent = sim ? 'Feito' : 'Marcar feito';
      m.closest('.g-mel').classList.toggle('feito', sim);
    });
    $('#guia-corpo').addEventListener('change', (e) => {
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
      if (e.key === 'Escape' && !$('#guia').hidden) { e.stopImmediatePropagation(); fechar(); }
    }, true);
    if (/^#(trofeus|cem|desafios)$/.test(location.hash)) { atual = location.hash.slice(1); abrir(); } else if (location.hash === '#guia') abrir();
  }

  window.addEventListener('botoes', () => { if (dados && atual && !$('#guia').hidden) { const y = $('#guia-corpo').scrollTop; mostrar(atual); $('#guia-corpo').scrollTop = y; } });
  // guia aberto antes de o mapa carregar: refaz para entrar minimapa e o que já foi feito
  window.addEventListener('mapa-pronto', () => { lerMarcados(); if (dados && atual && !$('#guia').hidden) { const y = $('#guia-corpo').scrollTop; mostrar(atual); $('#guia-corpo').scrollTop = y; } });

  window.GUIA = { abrir: async (id) => { atual = id || atual; await abrir(); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
