// Layout dos botões (Xbox ou PlayStation), salvo no aparelho. Os textos usam códigos tipo [RB], [CIMA].
window.BOTOES = (() => {
  const CHAVE = 'gta6:botoes';
  const DIR = { CIMA: 'direcional ↑', BAIXO: 'direcional ↓', DIREITA: 'direcional →', ESQUERDA: 'direcional ←' };
  const LAYOUTS = {
    ps: { nome: 'PlayStation', A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', LS: 'L3', RS: 'R3', MENU: 'Options', VIEW: 'Touchpad' },
    xbox: { nome: 'Xbox', A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', LS: 'LS', RS: 'RS', MENU: 'Menu', VIEW: 'Exibir' },
  };
  let atual = 'ps';
  try { const v = localStorage.getItem(CHAVE); if (LAYOUTS[v]) atual = v; } catch { /* sem armazenamento */ }
  const cor = { A: 'b-x', B: 'b-o', X: 'b-q', Y: 'b-t' };
  return {
    LAYOUTS,
    get atual() { return atual; },
    nome() { return LAYOUTS[atual].nome; },
    trocar(v) {
      if (!LAYOUTS[v] || v === atual) return;
      atual = v;
      try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento */ }
      window.dispatchEvent(new CustomEvent('botoes'));
    },
    // troca [RB], [CIMA]... pelo botão do layout escolhido (só códigos conhecidos)
    trocarCodigos(html) {
      return html.replace(/\[([A-Z]{1,8})\](?!\()/g, (m, k) => {
        if (DIR[k]) return `<kbd class="tecla">${DIR[k]}</kbd>`;
        const t = LAYOUTS[atual][k];
        if (!t || k === 'nome') return m;
        return `<kbd class="tecla${atual === 'ps' && cor[k] ? ' ' + cor[k] : ''}">${t}</kbd>`;
      });
    },
    // seletor pronto (botões Xbox / PlayStation)
    seletor() {
      return `<div class="sel-botoes" role="radiogroup" aria-label="Botões do controle">${Object.entries(LAYOUTS).map(([k, l]) =>
        `<button type="button" role="radio" aria-checked="${k === atual}" class="${k === atual ? 'ativo' : ''}" data-botoes="${k}">${l.nome}</button>`).join('')}</div>`;
    },
  };
})();
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-botoes]');
  if (b) window.BOTOES.trocar(b.dataset.botoes);
});
window.addEventListener('botoes', () => {
  document.querySelectorAll('.sel-botoes button').forEach((b) => {
    const on = b.dataset.botoes === window.BOTOES.atual;
    b.classList.toggle('ativo', on); b.setAttribute('aria-checked', String(on));
  });
});
