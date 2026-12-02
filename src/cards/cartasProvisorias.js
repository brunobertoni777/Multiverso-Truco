const PALO_EMOJI = {
  espada: '⚔️',
  basto: '🪵',
  oro: '🪙',
  copa: '🏆'
};

export function renderCartaProvisoria(carta, { oculta = false, jugable = false, indice = 0 } = {}) {
  if (oculta) {
    return `<div class="w-16 h-24 sm:w-20 sm:h-28 rounded-lg bg-[#7a1f2b] border-2 border-[#c9a24b] flex items-center justify-center shadow-md select-none" aria-label="Carta oculta">
      <span class="text-xl text-[#c9a24b]">★</span>
    </div>`;
  }
  const tag = jugable ? 'button' : 'div';
  const attrs = jugable
    ? `type="button" data-carta-indice="${indice}" aria-label="Jugar ${carta.valor} de ${carta.palo}"`
    : `aria-label="${carta.valor} de ${carta.palo}"`;
  const cls = jugable
    ? 'cursor-pointer hover:-translate-y-2 focus:outline-none focus:ring-2 focus:ring-[#c9a24b] transition-transform'
    : '';
  return `<${tag} ${attrs} class="w-16 h-24 sm:w-20 sm:h-28 rounded-lg bg-[#f2e6c9] text-[#2b1a10] border-2 border-[#c9a24b] flex flex-col items-center justify-between p-1.5 shadow-md select-none ${cls}">
    <span class="text-xs font-bold self-start">${carta.valor}</span>
    <span class="text-2xl">${PALO_EMOJI[carta.palo] || ''}</span>
    <span class="text-[10px] uppercase tracking-wide self-end">${carta.palo}</span>
  </${tag}>`;
}
