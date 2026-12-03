import { RIVALES } from '../data/rivales.js';
import { obtenerEscenario } from '../data/escenarios.js';
import { aplicarEscenario } from './escenariosView.js';

const CATEGORIAS = ['Próceres', 'Deportistas', 'Streamers', 'YouTubers', 'Mitos'];

export function renderMenu(container, configActual, onJugar) {
  let categoriaActiva = CATEGORIAS[0];
  let rivalId = configActual.rivalId || RIVALES[0].id;
  const cfg = {
    objetivo: configActual.objetivo || 30,
    flor: Boolean(configActual.flor),
    sonido: configActual.sonido !== false,
    modo: configActual.modo || 'clasico',
    render3d: Boolean(configActual.render3d),
    calidad3d: configActual.calidad3d || 'alta',
    ritmo: configActual.ritmo || 'normal',
    textoGrande: Boolean(configActual.textoGrande),
    posicionTexto: configActual.posicionTexto === 'abajo' ? 'abajo' : 'lado',
    avisarBaza: Boolean(configActual.avisarBaza),
    estiloCarta: configActual.estiloCarta === 'retro' ? 'retro' : 'toon',
    arcade: false,
    practica: false
  };

  container.innerHTML = `
    <div id="menu-root" class="escenario-root p-4 sm:p-6">
      <div class="escenario-capas" id="menu-capas"></div>
      <div class="escenario-luz" id="menu-luz"></div>
      <div class="escenario-vineta"></div>

      <div class="relative z-10 max-w-4xl mx-auto w-full flex flex-col gap-5">
        <header class="text-center">
          <h1 class="font-titulo text-2xl sm:text-4xl text-[#f2e6c9]">Truco Argentino</h1>
          <p class="font-filete text-lg sm:text-2xl text-[#c9a24b]">Multiverso Criollo</p>
        </header>

        <nav class="flex flex-wrap justify-center gap-2" aria-label="Categorías de rivales">
          ${CATEGORIAS.map(cat => `
            <button type="button" data-cat="${cat}" class="btn-madera text-xs sm:text-sm cat-tab" aria-label="Categoría ${cat}">${cat}</button>
          `).join('')}
        </nav>

        <section id="lista-rivales" class="grid grid-cols-1 sm:grid-cols-3 gap-3"></section>

        <section id="ficha-rival" class="mesa-pano p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4"></section>

        <section class="veta-madera border-2 border-[#c9a24b] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <label class="flex items-center justify-between gap-2">
            <span>Puntos:</span>
            <select id="opt-objetivo" class="btn-madera text-xs py-1 px-2" aria-label="Puntos objetivo">
              <option value="15" ${cfg.objetivo === 15 ? 'selected' : ''}>15 pts</option>
              <option value="30" ${cfg.objetivo === 30 ? 'selected' : ''}>30 pts</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Flor:</span>
            <input id="opt-flor" type="checkbox" ${cfg.flor ? 'checked' : ''} class="w-5 h-5 accent-[#c9a24b]" aria-label="Activar Flor" />
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Sonido:</span>
            <input id="opt-sonido" type="checkbox" ${cfg.sonido ? 'checked' : ''} class="w-5 h-5 accent-[#c9a24b]" aria-label="Activar Sonido" />
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Modo:</span>
            <select id="opt-modo" class="btn-madera text-xs py-1 px-2" aria-label="Modo de juego">
              <option value="clasico" ${cfg.modo === 'clasico' ? 'selected' : ''}>Clásico</option>
              <option value="copa" ${cfg.modo === 'copa' ? 'selected' : ''}>Copa</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Vista:</span>
            <select id="opt-vista" class="btn-madera text-xs py-1 px-2" aria-label="Vista de la partida">
              <option value="2d" ${!cfg.render3d ? 'selected' : ''}>2D</option>
              <option value="3d" ${cfg.render3d ? 'selected' : ''}>3D</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Calidad 3D:</span>
            <select id="opt-calidad3d" class="btn-madera text-xs py-1 px-2" aria-label="Calidad de la vista 3D">
              <option value="alta" ${cfg.calidad3d === 'alta' ? 'selected' : ''}>Alta</option>
              <option value="media" ${cfg.calidad3d === 'media' ? 'selected' : ''}>Media</option>
              <option value="baja" ${cfg.calidad3d === 'baja' ? 'selected' : ''}>Baja</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Ritmo del juego:</span>
            <select id="opt-ritmo" class="btn-madera text-xs py-1 px-2" aria-label="Ritmo del juego">
              <option value="lento" ${cfg.ritmo === 'lento' ? 'selected' : ''}>Lento</option>
              <option value="normal" ${cfg.ritmo === 'normal' ? 'selected' : ''}>Normal</option>
              <option value="rapido" ${cfg.ritmo === 'rapido' ? 'selected' : ''}>Rápido</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Texto grande:</span>
            <input id="opt-texto-grande" type="checkbox" ${cfg.textoGrande ? 'checked' : ''} class="w-5 h-5 accent-[#c9a24b]" aria-label="Texto grande" />
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Estilo visual:</span>
            <select id="opt-estilo-carta" class="btn-madera text-xs py-1 px-2" aria-label="Estilo visual de cartas y HUD">
              <option value="toon" ${cfg.estiloCarta === 'toon' ? 'selected' : ''}>Toon limpio</option>
              <option value="retro" ${cfg.estiloCarta === 'retro' ? 'selected' : ''}>Retro oscuro</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Posición del texto:</span>
            <select id="opt-posicion-texto" class="btn-madera text-xs py-1 px-2" aria-label="Posición del texto del rival">
              <option value="lado" ${cfg.posicionTexto === 'lado' ? 'selected' : ''}>Al lado del rival</option>
              <option value="abajo" ${cfg.posicionTexto === 'abajo' ? 'selected' : ''}>Abajo (subtítulos)</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Avisar al ganar cada baza:</span>
            <input id="opt-avisar-baza" type="checkbox" ${cfg.avisarBaza ? 'checked' : ''} class="w-5 h-5 accent-[#c9a24b]" aria-label="Avisar al ganar cada baza" />
          </label>
          <label class="flex items-center justify-between gap-2 opacity-60">
            <span>Modo Arcade:</span>
            <input id="opt-arcade" type="checkbox" disabled class="w-5 h-5" aria-label="Modo Arcade (próximamente)" />
          </label>
          <label class="flex items-center justify-between gap-2 opacity-60">
            <span>Modo Práctica:</span>
            <input id="opt-practica" type="checkbox" disabled class="w-5 h-5" aria-label="Modo Práctica (próximamente)" />
          </label>
        </section>

        <footer class="flex flex-wrap justify-center gap-3">
          <button id="btn-jugar" type="button" class="btn-madera text-base sm:text-lg px-8" aria-label="Jugar partida">¡Jugar!</button>
          <button id="btn-reglas" type="button" class="btn-madera text-base" aria-label="Ver reglas del Truco">Reglas</button>
        </footer>
      </div>

      <dialog id="modal-reglas" class="pizarron-tiza p-5 max-w-lg w-[92%] m-auto">
        <h2 class="font-titulo text-xl text-[#c9a24b] mb-3">Reglas del Truco Argentino</h2>
        <ul class="text-sm space-y-2 list-disc pl-5">
          <li>Se juega con mazo español de 40 cartas (sin 8 ni 9).</li>
          <li><strong>Envido</strong>: se canta solo en la 1ª baza. Figuras (10, 11, 12) valen 0.</li>
          <li><strong>Truco</strong>: vale 2, Retruco 3, Vale Cuatro 4. Solo sube quien no cantó el nivel anterior.</li>
          <li><strong>Pardas</strong>: parda en 1ª define la 2ª; parda en 2ª gana quien ganó la 1ª; parda en 3ª gana el mano.</li>
        </ul>
        <div class="mt-4 text-right">
          <button id="btn-cerrar-reglas" type="button" class="btn-madera text-sm" aria-label="Cerrar reglas">Cerrar</button>
        </div>
      </dialog>
    </div>
  `;

  aplicarEscenario(
    container.querySelector('#menu-root'),
    container.querySelector('#ficha-rival'),
    container.querySelector('#menu-luz'),
    container.querySelector('#menu-capas'),
    'bodegon'
  );

  const listaEl = container.querySelector('#lista-rivales');
  const fichaEl = container.querySelector('#ficha-rival');

  function renderLista() {
    const filtrados = RIVALES.filter(r => r.categoria === categoriaActiva);
    if (!filtrados.some(r => r.id === rivalId)) {
      rivalId = filtrados[0].id;
    }
    listaEl.innerHTML = filtrados.map(r => `
      <button type="button" data-rival="${r.id}" aria-label="Elegir a ${r.nombre}"
        class="btn-madera text-left flex items-center gap-3 ${r.id === rivalId ? 'ring-2 ring-[#c9a24b]' : ''}">
        <span class="text-2xl">${r.avatar}</span>
        <div>
          <div class="font-bold text-sm">${r.nombre}</div>
          <div class="text-xs text-[#c9a24b]">${'★'.repeat(r.dificultad)}${'☆'.repeat(5 - r.dificultad)}</div>
        </div>
      </button>
    `).join('');

    listaEl.querySelectorAll('[data-rival]').forEach(btn => {
      btn.addEventListener('click', () => {
        rivalId = btn.dataset.rival;
        renderLista();
        renderFicha();
      });
    });
  }

  function renderFicha() {
    const r = RIVALES.find(x => x.id === rivalId) || RIVALES[0];
    const esc = obtenerEscenario(r.escenarioId);
    fichaEl.innerHTML = `
      <div class="text-5xl sm:text-6xl select-none">${r.avatar}</div>
      <div class="flex-1 text-center sm:text-left">
        <h2 class="font-titulo text-xl text-[#f2e6c9]">${r.nombre}</h2>
        <p class="text-xs text-[#c9a24b] mb-1">${r.estilo} · ${'★'.repeat(r.dificultad)}</p>
        <p class="text-sm text-[#f2e6c9]/90">${r.presentacion}</p>
      </div>
      <div class="w-28 h-16 rounded-lg border-2 border-[#c9a24b] flex items-end p-1.5 text-[10px] font-semibold shadow"
           style="background:${esc.fondo}">
        <span class="bg-black/60 px-1.5 py-0.5 rounded text-[#f2e6c9] truncate w-full text-center">${esc.nombre}</span>
      </div>
    `;
  }

  container.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      categoriaActiva = btn.dataset.cat;
      renderLista();
      renderFicha();
    });
  });

  const modal = container.querySelector('#modal-reglas');
  container.querySelector('#btn-reglas').addEventListener('click', () => modal.showModal());
  container.querySelector('#btn-cerrar-reglas').addEventListener('click', () => modal.close());

  container.querySelector('#btn-jugar').addEventListener('click', () => {
    onJugar({
      rivalId,
      objetivo: Number(container.querySelector('#opt-objetivo').value),
      flor: container.querySelector('#opt-flor').checked,
      sonido: container.querySelector('#opt-sonido').checked,
      modo: container.querySelector('#opt-modo').value,
      render3d: container.querySelector('#opt-vista').value === '3d',
      calidad3d: container.querySelector('#opt-calidad3d').value,
      ritmo: container.querySelector('#opt-ritmo').value,
      textoGrande: container.querySelector('#opt-texto-grande').checked,
      posicionTexto: container.querySelector('#opt-posicion-texto').value,
      avisarBaza: container.querySelector('#opt-avisar-baza').checked,
      estiloCarta: container.querySelector('#opt-estilo-carta').value
    });
  });

  renderLista();
  renderFicha();
}
