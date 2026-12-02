import { renderEscenariosPreview } from './ui/escenariosView.js';
import { renderCartasPreview } from './ui/cartasView.js';
import { renderMenu } from './ui/menuView.js';
import { renderMesa } from './ui/mesaView.js';

const app = document.getElementById('app');
let configPartida = {
  rivalId: 'san_martin',
  objetivo: 30,
  flor: false,
  sonido: true,
  modo: 'clasico'
};

function enrutar() {
  const hash = window.location.hash;
  if (hash === '#escenarios') {
    renderEscenariosPreview(app);
  } else if (hash === '#cartas') {
    renderCartasPreview(app);
  } else if (hash === '#mesa') {
    renderMesa(app, configPartida, () => {
      window.location.hash = '#menu';
    });
  } else {
    renderMenu(app, configPartida, (nuevaCfg) => {
      configPartida = { ...configPartida, ...nuevaCfg };
      window.location.hash = '#mesa';
    });
  }
}

window.addEventListener('hashchange', enrutar);
enrutar();
