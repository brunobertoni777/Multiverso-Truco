import { nuevaPartida, repartir, jugadasLegales, aplicarJugada, FASES } from '../engine/motor.js';
import { obtenerRival } from '../data/rivales.js';
import { decidirJugada, crearEstadoIA, actualizarEstadoIA, obtenerDelay } from '../ai/ia.js';
import { CHAMUYOS, crearMemoriaRival, crearEstadoChamuyo, usarChamuyo } from '../ai/viveza.js';
import { aplicarEscenario } from './escenariosView.js';
import { renderCarta } from '../cards/cartasSvg.js';
import { obtenerDialogo, evaluarTell } from '../dialogs/dialogos.js';
import { desbloquearAudio, setSilencio, iniciarAmbiente, detenerAmbiente, sonidoTick } from '../audio/audio.js';

const ETIQUETAS_JUGADA = {
  CANTAR_ENVIDO: 'Envido',
  CANTAR_REAL_ENVIDO: 'Real Envido',
  CANTAR_FALTA_ENVIDO: 'Falta Envido',
  CANTAR_FLOR: 'Flor',
  CANTAR_CONTRAFLOR: 'Contraflor',
  CANTAR_CONTRAFLOR_RESTO: 'Contraflor al Resto',
  CANTAR_TRUCO: 'Truco',
  CANTAR_RETRUCO: 'Retruco',
  CANTAR_VALE_CUATRO: 'Vale Cuatro',
  QUIERO: 'Quiero',
  NO_QUIERO: 'No quiero',
  IRSE_AL_MAZO: 'Irse al mazo'
};

function renderGrupoFosforos(n) {
  // 1..5 fósforos en SVG simple
  const palos = [];
  if (n >= 1) palos.push('<line x1="4" y1="4" x2="4" y2="20" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="4" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 2) palos.push('<line x1="4" y1="20" x2="20" y2="20" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="20" cy="20" r="1.8" fill="#7a1f2b"/>');
  if (n >= 3) palos.push('<line x1="20" y1="20" x2="20" y2="4" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="20" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 4) palos.push('<line x1="20" y1="4" x2="4" y2="4" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="4" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 5) palos.push('<line x1="3" y1="19" x2="21" y2="5" stroke="#c9a24b" stroke-width="2.2"/>');
  return `<svg width="24" height="24" viewBox="0 0 24 24" class="inline-block">${palos.join('')}</svg>`;
}

function renderFosforos(puntos, objetivo) {
  const grupos = [];
  let rest = puntos;
  while (rest > 0) {
    const g = Math.min(5, rest);
    grupos.push(renderGrupoFosforos(g));
    rest -= g;
  }
  const etiqueta = objetivo === 30
    ? (puntos >= 15 ? `Buenas (${puntos - 15})` : `Malas (${puntos})`)
    : `${puntos}/${objetivo}`;
  return `<div class="flex flex-wrap items-center gap-1">${grupos.join('')}<span class="text-xs ml-1 text-[#c9a24b]">${etiqueta}</span></div>`;
}

export function renderMesa(container, config, onCambiarRival) {
  let rival = obtenerRival(config.rivalId);
  let estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
  let estadoIA = crearEstadoIA();
  let memoria = crearMemoriaRival();
  let chamuyo = crearEstadoChamuyo();
  let historialRonda = [];
  let silencio = !config.sonido;
  let iaTimer = null;
  let logAbierto = false;
  let globoTimer = null;

  function mostrarGlobo(evento, tell = false) {
    const texto = obtenerDialogo(rival.id, evento);
    const globo = container.querySelector('#globo-ia');
    const avatar = container.querySelector('#avatar-ia');
    if (globo && texto) {
      globo.textContent = texto;
      globo.classList.remove('hidden');
      if (globoTimer) clearTimeout(globoTimer);
      globoTimer = setTimeout(() => globo.classList.add('hidden'), 3200);
    }
    if (avatar) {
      const claseTell = evaluarTell(rival.id, tell);
      avatar.className = `text-2xl inline-block ${claseTell}`;
    }
  }

  container.innerHTML = `
    <div id="mesa-root" class="escenario-root p-2 sm:p-4">
      <div class="escenario-capas" id="mesa-capas"></div>
      <div class="escenario-luz" id="mesa-luz"></div>
      <div class="escenario-vineta"></div>

      <header class="relative z-10 flex flex-wrap items-center justify-between gap-2 max-w-5xl mx-auto w-full">
        <div class="flex items-center gap-2">
          <span id="avatar-ia" class="text-2xl inline-block">${rival.avatar}</span>
          <div>
            <div class="font-titulo text-sm sm:text-base">${rival.nombre}</div>
            <div id="ind-estado-ia" class="text-[11px] text-[#c9a24b]"></div>
          </div>
        </div>

        <div class="tablita-fosforos flex items-center gap-4 text-xs">
          <div><span class="font-bold">Nosotros:</span> <span id="pts-j0"></span></div>
          <div><span class="font-bold">Ellos:</span> <span id="pts-j1"></span></div>
        </div>

        <div class="flex items-center gap-1.5">
          <button id="btn-silencio" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Alternar silencio">${silencio ? '🔇' : '🔊'}</button>
          <button id="btn-log-toggle" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Mostrar u ocultar historial">Log</button>
          <button id="btn-reiniciar" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Reiniciar partida">Reiniciar</button>
          <button id="btn-cambiar-rival" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Cambiar rival">Rival</button>
        </div>
      </header>

      <div class="relative z-10 flex-1 flex flex-col lg:flex-row gap-3 max-w-5xl mx-auto w-full my-2">
        <main id="mesa-pano" class="mesa-pano flex-1 p-3 sm:p-5 flex flex-col justify-between gap-3">
          <div class="flex flex-col items-center gap-2">
            <div id="mano-ia" class="flex justify-center gap-2"></div>
            <div id="globo-ia" class="globo-filete font-filete text-sm hidden"></div>
          </div>

          <div class="flex flex-col items-center gap-2 my-2">
            <div id="ind-baza" class="text-xs uppercase tracking-wider text-[#f2e6c9]/80"></div>
            <div id="zona-bazas" class="grid grid-cols-3 gap-2 sm:gap-4 min-h-[110px] items-center"></div>
          </div>

          <div class="flex flex-col items-center gap-3">
            <div id="mano-j0" class="flex justify-center gap-2 sm:gap-3"></div>
            <div id="botones-contextuales" class="flex flex-wrap justify-center gap-2"></div>
            <div id="panel-chamuyo" class="flex flex-wrap justify-center gap-1.5"></div>
          </div>
        </main>

        <aside id="panel-log" class="veta-madera border-2 border-[#c9a24b] rounded-xl p-3 w-full lg:w-64 text-xs hidden lg:block">
          <h3 class="font-titulo text-sm text-[#c9a24b] mb-2">Historial de ronda</h3>
          <div id="log-apuestas" class="mb-2 text-[#f2e6c9]/90"></div>
          <ul id="log-lista" class="space-y-1 max-h-48 overflow-y-auto"></ul>
        </aside>
      </div>
    </div>
  `;

  const rootEl = container.querySelector('#mesa-root');
  const panoEl = container.querySelector('#mesa-pano');
  const luzEl = container.querySelector('#mesa-luz');
  const capasEl = container.querySelector('#mesa-capas');

  function registrarLog(texto) {
    historialRonda.push(texto);
  }

  function ejecutarAccion(jugada, quien = 0) {
    const nombre = quien === 0 ? 'Vos' : rival.nombre;
    if (jugada.tipo === 'JUGAR_CARTA') {
      const c = estado.manos[quien][jugada.indice];
      registrarLog(`${nombre}: ${c.valor} de ${c.palo}`);
    } else {
      registrarLog(`${nombre}: ${ETIQUETAS_JUGADA[jugada.tipo] || jugada.tipo}`);
    }

    estado = aplicarJugada(estado, jugada);
    estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);

    if (estado.ultimoEvento?.tipo === 'ENVIDO_QUIERO') {
      const [t0, t1] = estado.ultimoEvento.tantos;
      registrarLog(`Envido resuelto [${t0} vs ${t1}]`);
    }

    if (quien === 1) {
      const evMap = {
        CANTAR_ENVIDO: 'envido',
        CANTAR_REAL_ENVIDO: 'envido',
        CANTAR_FALTA_ENVIDO: 'envido',
        CANTAR_TRUCO: 'truco',
        CANTAR_RETRUCO: 'truco',
        CANTAR_VALE_CUATRO: 'truco',
        QUIERO: 'quiero',
        NO_QUIERO: 'no_quiero'
      };
      if (evMap[jugada.tipo]) {
        mostrarGlobo(evMap[jugada.tipo], Math.random() < 0.4);
      }
    }

    render();
    programarTurnoIA();
  }

  function programarTurnoIA() {
    if (iaTimer) clearTimeout(iaTimer);
    if (estado.fase === FASES.FIN_RONDA || estado.fase === FASES.FIN_PARTIDA) return;

    const turnoIA = (estado.fase === FASES.TURNO && estado.turno === 1) ||
      (estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente?.a === 1);

    if (!turnoIA) return;

    iaTimer = setTimeout(() => {
      const jugada = decidirJugada(estado, 1, rival, {
        ...estadoIA,
        memoria,
        sesgoChamuyo: chamuyo.sesgoActual
      });
      if (jugada) ejecutarAccion(jugada, 1);
    }, obtenerDelay(rival));
  }

  function render() {
    aplicarEscenario(rootEl, panoEl, luzEl, capasEl, rival.escenarioId, estadoIA.tilteado > 0);

    container.querySelector('#ind-estado-ia').textContent = estadoIA.tilteado > 0 ? '🔥 Tilteado' : rival.estilo;
    container.querySelector('#pts-j0').innerHTML = renderFosforos(estado.puntos[0], estado.config.objetivo);
    container.querySelector('#pts-j1').innerHTML = renderFosforos(estado.puntos[1], estado.config.objetivo);

    const manoTexto = estado.mano === 0 ? 'Sos mano' : `${rival.nombre} es mano`;
    container.querySelector('#ind-baza').textContent = `Ronda ${estado.ronda} · Baza ${Math.min(3, estado.bazas.length + 1)}/3 · ${manoTexto}`;

    // Mano IA
    container.querySelector('#mano-ia').innerHTML = estado.manos[1]
      .map(() => renderCarta(null, { oculta: true }))
      .join('');

    // Zona bazas
    const bazasHtml = [0, 1, 2].map(i => {
      const c1 = estado.mesa[1][i];
      const c0 = estado.mesa[0][i];
      return `
        <div class="flex flex-col items-center gap-1 min-h-[100px] justify-center bg-black/20 rounded-lg p-1.5">
          ${c1 ? renderCarta(c1) : '<div class="w-12 h-16 border border-dashed border-[#c9a24b]/30 rounded"></div>'}
          ${c0 ? renderCarta(c0) : '<div class="w-12 h-16 border border-dashed border-[#c9a24b]/30 rounded"></div>'}
        </div>
      `;
    }).join('');
    container.querySelector('#zona-bazas').innerHTML = bazasHtml;

    // Mano jugador
    const legalesJ0 = jugadasLegales(estado, 0);
    const puedeJugarCarta = legalesJ0.some(j => j.tipo === 'JUGAR_CARTA');
    container.querySelector('#mano-j0').innerHTML = estado.manos[0]
      .map((c, idx) => renderCarta(c, { jugable: puedeJugarCarta, indice: idx }))
      .join('');

    container.querySelectorAll('[data-carta-indice]').forEach(btn => {
      btn.addEventListener('click', () => {
        ejecutarAccion({ tipo: 'JUGAR_CARTA', indice: Number(btn.dataset.cartaIndice) }, 0);
      });
    });

    // Botones contextuales SOLO desde jugadasLegales()
    const botonesEl = container.querySelector('#botones-contextuales');
    if (estado.fase === FASES.FIN_RONDA) {
      const g = estado.ultimoEvento?.ganador;
      botonesEl.innerHTML = `
        <div class="globo-filete text-sm font-bold">Fin de ronda · Ganó ${g === 0 ? 'Nosotros' : rival.nombre} (+${estado.ultimoEvento?.puntos || 1})</div>
        <button id="btn-sig-ronda" type="button" class="btn-madera text-sm" aria-label="Repartir siguiente ronda">Siguiente ronda</button>
      `;
      botonesEl.querySelector('#btn-sig-ronda').addEventListener('click', () => {
        estado = repartir(estado);
        estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);
        chamuyo = crearEstadoChamuyo();
        historialRonda = [];
        if (quien === 1) {
      const evMap = {
        CANTAR_ENVIDO: 'envido',
        CANTAR_REAL_ENVIDO: 'envido',
        CANTAR_FALTA_ENVIDO: 'envido',
        CANTAR_TRUCO: 'truco',
        CANTAR_RETRUCO: 'truco',
        CANTAR_VALE_CUATRO: 'truco',
        QUIERO: 'quiero',
        NO_QUIERO: 'no_quiero'
      };
      if (evMap[jugada.tipo]) {
        mostrarGlobo(evMap[jugada.tipo], Math.random() < 0.4);
      }
    }

    render();
        programarTurnoIA();
      });
    } else if (estado.fase === FASES.FIN_PARTIDA) {
      const g = estado.ganadorPartida;
      botonesEl.innerHTML = `
        <div class="globo-filete text-base font-bold">${g === 0 ? '¡Ganaste la partida!' : `Ganó ${rival.nombre}`} (${estado.puntos[0]} - ${estado.puntos[1]})</div>
        <button id="btn-revancha" type="button" class="btn-madera text-sm" aria-label="Jugar revancha">Revancha</button>
      `;
      botonesEl.querySelector('#btn-revancha').addEventListener('click', () => {
        estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
        estadoIA = crearEstadoIA();
        chamuyo = crearEstadoChamuyo();
        historialRonda = [];
        if (quien === 1) {
      const evMap = {
        CANTAR_ENVIDO: 'envido',
        CANTAR_REAL_ENVIDO: 'envido',
        CANTAR_FALTA_ENVIDO: 'envido',
        CANTAR_TRUCO: 'truco',
        CANTAR_RETRUCO: 'truco',
        CANTAR_VALE_CUATRO: 'truco',
        QUIERO: 'quiero',
        NO_QUIERO: 'no_quiero'
      };
      if (evMap[jugada.tipo]) {
        mostrarGlobo(evMap[jugada.tipo], Math.random() < 0.4);
      }
    }

    render();
        programarTurnoIA();
      });
    } else {
      const cantos = legalesJ0.filter(j => j.tipo !== 'JUGAR_CARTA');
      botonesEl.innerHTML = cantos.map(j => `
        <button type="button" data-jugada="${j.tipo}" class="btn-madera text-xs sm:text-sm" aria-label="${ETIQUETAS_JUGADA[j.tipo] || j.tipo}">
          ${ETIQUETAS_JUGADA[j.tipo] || j.tipo}
        </button>
      `).join('');

      botonesEl.querySelectorAll('[data-jugada]').forEach(btn => {
        btn.addEventListener('click', () => {
          ejecutarAccion({ tipo: btn.dataset.jugada }, 0);
        });
      });
    }

    // Panel de chamuyo
    const chamuyoEl = container.querySelector('#panel-chamuyo');
    chamuyoEl.innerHTML = CHAMUYOS.map(c => {
      const usado = chamuyo.usadosEnRonda.has(c.id);
      return `<button type="button" data-chamuyo="${c.id}" ${usado ? 'disabled' : ''} class="btn-madera text-[11px] px-2 py-1 opacity-90" aria-label="Chamuyo: ${c.texto}">${c.texto}</button>`;
    }).join('');

    chamuyoEl.querySelectorAll('[data-chamuyo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = usarChamuyo(chamuyo, btn.dataset.chamuyo, rival.params.percepcion);
        if (res.ok) {
          chamuyo = res.estado;
          registrarLog(`Vos (chamuyo): "${res.texto}"`);
          if (quien === 1) {
      const evMap = {
        CANTAR_ENVIDO: 'envido',
        CANTAR_REAL_ENVIDO: 'envido',
        CANTAR_FALTA_ENVIDO: 'envido',
        CANTAR_TRUCO: 'truco',
        CANTAR_RETRUCO: 'truco',
        CANTAR_VALE_CUATRO: 'truco',
        QUIERO: 'quiero',
        NO_QUIERO: 'no_quiero'
      };
      if (evMap[jugada.tipo]) {
        mostrarGlobo(evMap[jugada.tipo], Math.random() < 0.4);
      }
    }

    render();
        }
      });
    });

    // Log
    container.querySelector('#log-apuestas').textContent = `Truco nivel ${estado.truco.nivel} · Envido: ${estado.envido.estado}`;
    container.querySelector('#log-lista').innerHTML = historialRonda.map(l => `<li>• ${l}</li>`).join('');
  }

  container.querySelector('#btn-silencio').addEventListener('click', () => {
    desbloquearAudio();
    silencio = !silencio;
    setSilencio(silencio);
    container.querySelector('#btn-silencio').textContent = silencio ? '🔇' : '🔊';
  });

  container.querySelector('#btn-log-toggle').addEventListener('click', () => {
    logAbierto = !logAbierto;
    container.querySelector('#panel-log').classList.toggle('hidden', !logAbierto);
  });

  container.querySelector('#btn-reiniciar').addEventListener('click', () => {
    if (iaTimer) clearTimeout(iaTimer);
    estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
    estadoIA = crearEstadoIA();
    chamuyo = crearEstadoChamuyo();
    historialRonda = [];
    if (quien === 1) {
      const evMap = {
        CANTAR_ENVIDO: 'envido',
        CANTAR_REAL_ENVIDO: 'envido',
        CANTAR_FALTA_ENVIDO: 'envido',
        CANTAR_TRUCO: 'truco',
        CANTAR_RETRUCO: 'truco',
        CANTAR_VALE_CUATRO: 'truco',
        QUIERO: 'quiero',
        NO_QUIERO: 'no_quiero'
      };
      if (evMap[jugada.tipo]) {
        mostrarGlobo(evMap[jugada.tipo], Math.random() < 0.4);
      }
    }

    render();
    programarTurnoIA();
  });

  container.querySelector('#btn-cambiar-rival').addEventListener('click', () => {
    if (iaTimer) clearTimeout(iaTimer);
    detenerAmbiente();
    onCambiarRival();
  });

  setSilencio(silencio);
  const esc = aplicarEscenario(rootEl, panoEl, luzEl, capasEl, rival.escenarioId, false);
  if (!silencio) iniciarAmbiente(esc.ambiente);
  container.addEventListener('pointerdown', () => {
    desbloquearAudio();
    sonidoTick();
  }, { once: true });

  render();
  programarTurnoIA();
}
