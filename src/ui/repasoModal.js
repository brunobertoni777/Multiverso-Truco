import { renderCarta } from '../cards/cartasSvg.js';
import { renderMiniCarta, renderBaza } from '../ui3d/renderHistorialCartas.js';

export function generarChipsRepaso(memoria) {
  const chips = [];
  if (memoria.mentirasTuyasDescubiertas > 0) chips.push(`Descubierta (${memoria.mentirasTuyasDescubiertas})`);
  if (memoria.mentirasTuyasSospechadas > 0) chips.push(`Oculta (${memoria.mentirasTuyasSospechadas})`);
  if (memoria.vecesQueTeCreyo > 0) chips.push(`Se la creyó (${memoria.vecesQueTeCreyo})`);
  if (memoria.mentirasTuyasDescubiertas > 0 || memoria.mentirasTuyasSospechadas > 0) chips.push('Mintió');
  return chips;
}

export function renderRepasoRonda(container, estado, memoria, onCerrar) {
  const chips = generarChipsRepaso(memoria);
  const el = document.createElement('div');
  el.className = 'fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4';
  el.innerHTML = `
    <div class="pizarron-tiza p-5 max-w-md w-full flex flex-col gap-3">
      <h3 class="font-titulo text-lg text-[#c9a24b]">Repaso de Ronda ${estado.ronda}</h3>
      <div class="text-xs">Cartas reales del rival:</div>
      <div class="flex justify-center gap-2">
        ${(estado.cartasIniciales[1] || []).map(c => renderCarta(c)).join('')}
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${chips.map(ch => `<span class="px-2 py-0.5 rounded bg-[#7a1f2b] text-[#f2e6c9] text-xs">${ch}</span>`).join('')}
      </div>
      <button type="button" id="btn-cerrar-repaso" class="btn-madera text-sm self-end" aria-label="Cerrar repaso de ronda">Cerrar</button>
    </div>
  `;
  el.querySelector('#btn-cerrar-repaso').addEventListener('click', () => {
    el.remove();
    if (onCerrar) onCerrar();
  });
  container.appendChild(el);
}

// Reutiliza los datos del historial de cartas (ETAPA 12E). `ronda` es una ronda
// del historial de cartas jugadas.
export function renderRepasoRondaDesdeHistorial(container, ronda, memoria = {}, onCerrar = () => {}) {
  const cartasJ = (ronda?.cartasIniciales?.jugador || []).map(c => renderMiniCarta(c)).join('');
  const cartasR = (ronda?.cartasIniciales?.rival || []).map(c => renderMiniCarta(c)).join('');
  const bazas = (ronda?.bazas || []).map((b) => renderBaza(b, ronda?.rivalNombre || 'Rival')).join('');
  const chips = generarChipsRepaso(memoria);
  const el = document.createElement('div');
  el.className = 'fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4';
  el.innerHTML = `
    <div class="pizarron-tiza p-5 max-w-md w-full flex flex-col gap-3">
      <h3 class="font-titulo text-lg text-[#c9a24b]">Repaso de Ronda ${ronda?.ronda ?? ''}</h3>
      <div class="text-xs">Cartas iniciales:</div>
      <div class="flex justify-center gap-3"><span>Vos ${cartasJ}</span><span>${ronda?.rivalNombre || 'Rival'} ${cartasR}</span></div>
      <div class="flex flex-col gap-1 text-xs">${bazas}</div>
      <div class="flex flex-wrap gap-1.5">${chips.map(ch => `<span class="px-2 py-0.5 rounded bg-[#7a1f2b] text-[#f2e6c9] text-xs">${ch}</span>`).join('')}</div>
      <button type="button" id="btn-cerrar-repaso" class="btn-madera text-sm self-end" aria-label="Cerrar repaso de ronda">Cerrar</button>
    </div>`;
  el.querySelector('#btn-cerrar-repaso').addEventListener('click', () => { el.remove(); onCerrar(); });
  container.appendChild(el);
}
