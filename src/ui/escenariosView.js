import { ESCENARIOS, obtenerEscenario } from '../data/escenarios.js';

export function aplicarEscenario(root, mesaEl, luzEl, capasEl, escenarioId, tilteado = false) {
  const esc = obtenerEscenario(escenarioId);
  root.style.background = esc.fondo;
  root.classList.toggle('tilteado', tilteado);
  if (mesaEl) mesaEl.style.background = esc.pano;
  if (luzEl) luzEl.style.background = tilteado ? `${esc.tilt}, ${esc.luz}` : esc.luz;
  if (capasEl) capasEl.innerHTML = (esc.capas || []).slice(0, 3).join('');
  return esc;
}

export function renderEscenariosPreview(container) {
  container.innerHTML = `
    <div id="esc-root" class="escenario-root p-4">
      <div class="escenario-capas" id="esc-capas"></div>
      <div class="escenario-luz" id="esc-luz"></div>
      <div class="escenario-vineta"></div>

      <header class="relative z-10 flex flex-wrap items-center justify-between gap-3 max-w-4xl mx-auto w-full">
        <h1 class="font-titulo text-xl sm:text-2xl text-[#f2e6c9]">Vista de Escenarios (15)</h1>
        <div class="flex items-center gap-2">
          <select id="sel-escenario" aria-label="Seleccionar escenario" class="btn-madera text-sm">
            ${ESCENARIOS.map(e => `<option value="${e.id}">${e.nombre}</option>`).join('')}
          </select>
          <button id="btn-tilt" type="button" aria-label="Simular estado tilteado" class="btn-madera text-sm">
            Tilt: OFF
          </button>
        </div>
      </header>

      <main class="relative z-10 flex-1 flex items-center justify-center my-6">
        <div id="esc-mesa" class="mesa-pano w-full max-w-2xl p-6 flex flex-col items-center gap-6">
          <div class="globo-filete font-filete text-lg">¡Truco!</div>
          <div class="flex gap-4">
            <div class="w-16 h-24 rounded-lg bg-[#f2e6c9] text-[#2b1a10] border-2 border-[#c9a24b] flex items-center justify-center font-bold shadow">1 ⚔️</div>
            <div class="w-16 h-24 rounded-lg bg-[#f2e6c9] text-[#2b1a10] border-2 border-[#c9a24b] flex items-center justify-center font-bold shadow">7 ⚔️</div>
            <div class="w-16 h-24 rounded-lg bg-[#f2e6c9] text-[#2b1a10] border-2 border-[#c9a24b] flex items-center justify-center font-bold shadow">3 🪙</div>
          </div>
          <div class="tablita-fosforos text-xs">Buenas 0 · Malas 0</div>
        </div>
      </main>
    </div>
  `;

  const root = container.querySelector('#esc-root');
  const mesa = container.querySelector('#esc-mesa');
  const luz = container.querySelector('#esc-luz');
  const capas = container.querySelector('#esc-capas');
  const sel = container.querySelector('#sel-escenario');
  const btnTilt = container.querySelector('#btn-tilt');
  let tilteado = false;

  const actualizar = () => {
    aplicarEscenario(root, mesa, luz, capas, sel.value, tilteado);
    btnTilt.textContent = `Tilt: ${tilteado ? 'ON' : 'OFF'}`;
  };

  sel.addEventListener('change', actualizar);
  btnTilt.addEventListener('click', () => {
    tilteado = !tilteado;
    actualizar();
  });

  actualizar();
}
