import { BEBIDAS } from '../data/bebidas.js';
import { pedirBebida } from '../effects/nivelCabeza.js';
import { gastarMonedas } from '../economy/monedas.js';
import { fraseMozo, MOZO } from '../modes/bodegon.js';

export function renderBarraRapida(container, { estadoBodegon, estadoNivel, eco, onActualizar }) {
  if (!estadoBodegon.entreRondas) {
    container.innerHTML = '';
    return;
  }

  if (!estadoBodegon.mayor18Confirmado) {
    container.innerHTML = `
      <div class="pizarron-tiza p-4 max-w-sm mx-auto text-center">
        <p class="text-sm mb-3">Esta sección incluye bebidas alcohólicas. ¿Sos mayor de 18 años?</p>
        <div class="flex justify-center gap-3">
          <button type="button" id="btn-18-si" class="btn-madera text-xs" aria-label="Sí, soy mayor de 18">Sí</button>
          <button type="button" id="btn-18-no" class="btn-madera text-xs" aria-label="No, activar barra sin alcohol">No</button>
        </div>
      </div>
    `;
    container.querySelector('#btn-18-si').addEventListener('click', () => {
      estadoBodegon.mayor18Confirmado = true;
      renderBarraRapida(container, { estadoBodegon, estadoNivel, eco, onActualizar });
    });
    container.querySelector('#btn-18-no').addEventListener('click', () => {
      estadoBodegon.mayor18Confirmado = true;
      estadoBodegon.barraSinAlcohol = true;
      renderBarraRapida(container, { estadoBodegon, estadoNivel, eco, onActualizar });
    });
    return;
  }

  const lista = estadoBodegon.barraSinAlcohol
    ? BEBIDAS.filter(b => !b.alcohol)
    : BEBIDAS;

  container.innerHTML = `
    <div class="veta-madera border-2 border-[#c9a24b] rounded-xl p-3 max-w-xl mx-auto">
      <div class="flex items-center justify-between mb-2">
        <span class="font-filete text-base text-[#c9a24b]">${MOZO.avatar} ${MOZO.nombre}</span>
        <span class="text-xs">🪙 ${eco.saldo} · Nivel ${estadoNivel.nivel}/8</span>
      </div>
      <div id="mozo-msg" class="globo-filete text-xs mb-2">${fraseMozo('saludo')}</div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto">
        ${lista.map(b => `
          <button type="button" data-bebida="${b.id}" class="btn-madera text-left text-xs p-1.5" aria-label="Pedir ${b.nombre} por ${b.precio} monedas">
            <div>${b.emoji} ${b.nombre}</div>
            <div class="text-[10px] text-[#c9a24b]">🪙 ${b.precio}</div>
          </button>
        `).join('')}
        <button type="button" id="btn-propina" class="btn-madera text-left text-xs p-1.5" aria-label="Dar propina al mozo">
          <div>🎩 Propina al mozo</div>
          <div class="text-[10px] text-[#c9a24b]">🪙 2</div>
        </button>
      </div>
      <p class="text-[10px] text-[#f2e6c9]/70 mt-2 text-center">Solo para mayores de 18. Tomá con moderación.</p>
    </div>
  `;

  container.querySelectorAll('[data-bebida]').forEach(btn => {
    btn.addEventListener('click', () => {
      const bebida = BEBIDAS.find(x => x.id === btn.dataset.bebida);
      const res = pedirBebida(estadoNivel, bebida, eco, {
        entreRondas: estadoBodegon.entreRondas,
        barraSinAlcohol: estadoBodegon.barraSinAlcohol
      });
      if (onActualizar) onActualizar(res);
    });
  });

  container.querySelector('#btn-propina').addEventListener('click', () => {
    if (gastarMonedas(eco, 2, 'propina_mozo')) {
      container.querySelector('#mozo-msg').textContent = fraseMozo('propina');
      if (onActualizar) onActualizar({ ok: true, propina: true });
    }
  });
}
