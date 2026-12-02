import { PALOS, VALORES } from '../engine/motor.js';
import { renderCarta } from '../cards/cartasSvg.js';

export function renderCartasPreview(container) {
  const todas = [];
  for (const palo of PALOS) {
    for (const valor of VALORES) {
      todas.push(renderCarta({ palo, valor }));
    }
  }
  todas.push(renderCarta(null, { oculta: true }));

  container.innerHTML = `
    <div class="p-4 sm:p-6 max-w-5xl mx-auto">
      <header class="flex items-center justify-between mb-4">
        <h1 class="font-titulo text-xl sm:text-2xl text-[#f2e6c9]">Baraja Española SVG (40 cartas + dorso)</h1>
        <a href="#menu" class="btn-madera text-sm">Volver al menú</a>
      </header>
      <div class="mesa-pano p-4 flex flex-wrap justify-center gap-3" style="background:#1f5a3a">
        ${todas.join('')}
      </div>
    </div>
  `;
}
