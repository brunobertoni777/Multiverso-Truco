import { renderEscenariosPreview } from './ui/escenariosView.js';
import { renderCartasPreview } from './ui/cartasView.js';
import { renderMenu } from './ui/menuView.js';
import { renderMesa } from './ui/mesaView.js';
import { renderMesa3D } from './ui3d/main3d.js';

const app = document.getElementById('app');
let configPartida = {
  rivalId: 'san_martin',
  objetivo: 30,
  flor: false,
  sonido: true,
  modo: 'clasico',
  render3d: false,
  calidad3d: window.innerWidth < 640 ? 'media' : 'alta',
  posicionTexto: 'lado',
  avisarBaza: false,
  estiloCarta: 'toon'
};

let limpiarPantalla = null;
let avisoPendiente = null;

function mostrarAviso(texto) {
  if (!texto) return;
  const anterior = document.getElementById('aviso-3d');
  if (anterior) anterior.remove();

  const aviso = document.createElement('div');
  aviso.id = 'aviso-3d';
  aviso.className = 'globo-filete';
  aviso.setAttribute('role', 'status');
  aviso.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:1rem',
    'transform:translateX(-50%)',
    'z-index:9999',
    'max-width:min(92vw,28rem)',
    'font-size:0.85rem',
    'text-align:center',
    'padding:0.7rem 1rem'
  ].join(';');
  aviso.textContent = texto;
  document.body.appendChild(aviso);
  setTimeout(() => aviso.remove(), 7000);
}

function limpiarPantallaActual() {
  if (typeof limpiarPantalla === 'function') {
    try {
      limpiarPantalla();
    } catch (_) {
      // El desmontaje de la escena nunca debe romper la navegación.
    }
  }
  limpiarPantalla = null;
}

function montarMesa() {
  const alCambiarRival = () => {
    window.location.hash = '#menu';
  };

  if (configPartida.render3d) {
    limpiarPantalla = renderMesa3D(app, configPartida, alCambiarRival, {
      onFallback: (motivo) => {
        configPartida = { ...configPartida, render3d: false };
        avisoPendiente = motivo;
        enrutar();
      },
      onCambiarVista: () => {
        configPartida = { ...configPartida, render3d: false };
        enrutar();
      },
      onCalidad: (calidad) => {
        configPartida = { ...configPartida, calidad3d: calidad };
      }
    });
  } else {
    renderMesa(app, configPartida, alCambiarRival);
    if (avisoPendiente) {
      mostrarAviso(avisoPendiente);
      avisoPendiente = null;
    }
  }
}

function enrutar() {
  limpiarPantallaActual();
  const hash = window.location.hash;
  if (hash === '#escenarios') {
    renderEscenariosPreview(app);
  } else if (hash === '#cartas') {
    renderCartasPreview(app);
  } else if (hash === '#mesa') {
    montarMesa();
  } else {
    renderMenu(app, configPartida, (nuevaCfg) => {
      configPartida = { ...configPartida, ...nuevaCfg };
      window.location.hash = '#mesa';
    });
  }
}

window.addEventListener('hashchange', enrutar);
window.addEventListener('beforeunload', limpiarPantallaActual);
enrutar();
