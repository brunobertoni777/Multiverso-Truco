import { on } from '../events.js';

export const MOZO = {
  nombre: 'Don Casimiro',
  avatar: '🤵',
  frases: {
    saludo: [
      '¡Buenas noches, campeón! ¿Qué le sirvo hoy?',
      'Pase nomás, la mesa del fondo está lista.',
      'Acá en el bodegón siempre hay lugar para una mano más.'
    ],
    pedido: [
      '¡Marchando a la mesa, enseguida se lo alcanzo!',
      'Buena elección, de lo mejor de la casa.',
      'Ahí va, servido con la temperatura justa.'
    ],
    corte: [
      'Hasta acá llegamos por hoy, pibe. Le traigo un café de la casa.',
      'Mejor bajamos un cambio, ¿no? Este cortado corre por cuenta mía.'
    ],
    cafe: [
      'Un buen café doble y vuelve como nuevo al paño.',
      'Tómese este cortadito tranquilo.'
    ],
    propina: [
      '¡Muchas gracias, maestro! Se agradece el gesto.',
      '¡Un señor! Que tenga buena suerte en la próxima mano.'
    ],
    easter_tv: [
      '¡Gooool en la tele del bodegón! ¡Qué zapatazo al ángulo!',
      '¡Palo y afuera! El relator está más nervioso que usted.'
    ]
  }
};

export function fraseMozo(categoria) {
  const lista = MOZO.frases[categoria] || MOZO.frases.saludo;
  return lista[Math.floor(Math.random() * lista.length)];
}

export function crearEstadoBodegon() {
  return {
    mayor18Confirmado: false,
    barraSinAlcohol: false,
    entreRondas: false,
    hubVisible: false,
    ultimoResumen: null
  };
}

export function suscribirBodegonBus(estadoBodegon, { onHub, onEntreRondas } = {}) {
  const u1 = on('partida_terminada', (resumen) => {
    estadoBodegon.hubVisible = true;
    estadoBodegon.entreRondas = false;
    estadoBodegon.ultimoResumen = resumen;
    if (onHub) onHub(resumen);
  });
  const u2 = on('copa:categoria_ganada', (resumen) => {
    estadoBodegon.hubVisible = true;
    estadoBodegon.entreRondas = false;
    estadoBodegon.ultimoResumen = resumen;
    if (onHub) onHub(resumen);
  });
  const u3 = on('ronda_terminada', () => {
    estadoBodegon.entreRondas = true;
    if (onEntreRondas) onEntreRondas(true);
  });
  return () => { u1(); u2(); u3(); };
}
