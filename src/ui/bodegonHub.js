import { MOZO, fraseMozo } from '../modes/bodegon.js';
import { sonidoTick } from '../audio/audio.js';

export function renderBodegonHub(container, { resumen, eco, estadoNivel, onOtraPartida, onCambiarRival, onMenu }) {
  container.innerHTML = `
    <div class="escenario-root p-4 sm:p-6" style="background: linear-gradient(180deg, #2b1a10 0%, #3d2415 55%, #1c100a 100%)">
      <div class="relative z-10 max-w-4xl mx-auto w-full flex flex-col gap-4">
        <header class="flex items-center justify-between">
          <div>
            <h1 class="font-titulo text-2xl text-[#f2e6c9]">El Bodegón</h1>
            <p class="font-filete text-sm text-[#c9a24b]">Sobremesa y barra</p>
          </div>
          <div class="tablita-fosforos text-sm">🪙 ${eco.saldo} · Cabeza: ${estadoNivel.nivel}/8</div>
        </header>

        <section class="mesa-pano p-4 flex flex-col sm:flex-row items-center justify-between gap-4" style="background:#1f5a3a">
          <div>
            <h2 class="font-titulo text-lg text-[#f2e6c9]">${resumen?.gano ? '¡Partida ganada!' : 'Partida terminada'}</h2>
            <p class="text-sm text-[#c9a24b]">${resumen?.motivo || 'Resumen de la partida'}</p>
          </div>
          <div class="globo-filete text-xs max-w-xs">${MOZO.avatar} <strong>${MOZO.nombre}:</strong> <span id="hub-mozo-msg">${fraseMozo('saludo')}</span></div>
        </section>

        <section class="veta-madera border-2 border-[#c9a24b] rounded-xl p-3 flex items-center justify-around text-2xl">
          <button type="button" id="ee-gato" class="btn-madera text-xl" aria-label="Acariciar al gato">🐈</button>
          <button type="button" id="ee-tv" class="btn-madera text-xl" aria-label="Mirar el televisor">📺</button>
          <button type="button" id="ee-sifon" class="btn-madera text-xl" aria-label="Apretar el sifón de soda">🫧</button>
        </section>

        <footer class="flex flex-wrap justify-center gap-3">
          <button type="button" id="hub-otra" class="btn-madera" aria-label="Jugar otra partida">Otra partida</button>
          <button type="button" id="hub-rival" class="btn-madera" aria-label="Cambiar rival">Cambiar rival</button>
          <button type="button" id="hub-menu" class="btn-madera" aria-label="Volver al menú">Menú</button>
        </footer>
      </div>
    </div>
  `;

  const msgEl = container.querySelector('#hub-mozo-msg');
  container.querySelector('#ee-gato').addEventListener('click', () => {
    sonidoTick();
    msgEl.textContent = 'Miau~ (el gato del bodegón te mira de reojo).';
  });
  container.querySelector('#ee-tv').addEventListener('click', () => {
    sonidoTick();
    msgEl.textContent = fraseMozo('easter_tv');
  });
  container.querySelector('#ee-sifon').addEventListener('click', () => {
    sonidoTick();
    msgEl.textContent = '¡Pssshhh! Soda bien fría para la mesa.';
  });

  container.querySelector('#hub-otra').addEventListener('click', () => onOtraPartida && onOtraPartida());
  container.querySelector('#hub-rival').addEventListener('click', () => onCambiarRival && onCambiarRival());
  container.querySelector('#hub-menu').addEventListener('click', () => onMenu && onMenu());
}
