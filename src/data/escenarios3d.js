// Registro declarativo de escenarios 3D livianos.
// Cada escenario es sólo datos: fondo, niebla, luces, props procedurales,
// partículas, animaciones de ambiente y paño de la mesa.
// Agregar un escenario nuevo es agregar una entrada a ESCENARIOS_3D.
// No hay modelos externos ni texturas de internet: todo se construye con
// primitivas de Three.js desde src/ui3d/escenarios3d.js.

import { ESCENARIOS } from './escenarios.js';
import { RIVALES } from './rivales.js';
import { VARIANTES_BODEGON } from './escenariosBodegon.js';

export const TRANSICION_MS = 600;
export const MAX_OBJETOS_ANIMADOS = 30;
export const PROBABILIDAD_BODEGON = 0.25;

export const FORMAS_ESCENARIO = Object.freeze([
  'esfera',
  'capsula',
  'caja',
  'cilindro',
  'cono',
  'toro',
  'plano'
]);

export const TIPOS_PARTICULAS = Object.freeze([
  'nieve',
  'brasas',
  'chispas',
  'polvo',
  'luciernagas',
  'estrellas',
  'niebla',
  'leds',
  'rgb',
  'flashes'
]);

export const TIPOS_LUZ = Object.freeze(['ambiental', 'principal', 'puntual']);

export const ANIMACIONES_AMBIENTE = Object.freeze([
  'lampara',
  'fogon',
  'velas',
  'reflectores',
  'led',
  'pantalla',
  'banderas',
  'ponchos',
  'ramas',
  'luna',
  'aullido',
  'luzFantasma',
  'nieblaBaja',
  // Las partículas también forman parte del ambiente animado.
  ...TIPOS_PARTICULAS
]);

// Colores de referencia para auditar legibilidad sin depender del DOM.
export const COLOR_CARTA_3D = 0xf6ecd4;
export const COLOR_BOTON_3D = 0x4a2c17;
export const COLOR_TEXTO_BOTON_3D = 0xf2e6c9;

function parte(forma, color, params, opciones = {}) {
  const {
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    escala = [1, 1, 1],
    ...resto
  } = opciones;
  return { forma, color, params, pos, rot, escala, ...resto };
}

function grupo(id, partes, opciones = {}) {
  const {
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    escala = [1, 1, 1],
    ...resto
  } = opciones;
  return { id, partes, pos, rot, escala, ...resto };
}

function luz(tipo, color, opciones = {}) {
  return { tipo, color, ...opciones };
}

function suelo(color, opciones = {}) {
  return parte('plano', color, [18, 18], {
    pos: [0, 0.012, 0],
    rot: [-Math.PI / 2, 0, 0],
    ...opciones
  });
}

function llama(color, pos, escala = 1) {
  return parte('cono', color, [0.075 * escala, 0.24 * escala, 6], {
    pos,
    emisivo: true,
    emisivoIntensidad: 2.2,
    rol: 'llama'
  });
}

function vela(alto, colorCera = 0xe8dfc3) {
  return [
    parte('cilindro', colorCera, [0.035, 0.04, alto, 8], { pos: [0, alto / 2, 0] }),
    llama(0xffb35c, [0, alto + 0.07, 0], 0.9)
  ];
}

function arbol(alto = 1, color = 0x1c3a24) {
  return [
    parte('cilindro', 0x3b2a1a, [0.09 * alto, 0.12 * alto, 0.9 * alto, 7], {
      pos: [0, 0.45 * alto, 0]
    }),
    parte('cono', color, [0.65 * alto, 1.35 * alto, 7], { pos: [0, 1.35 * alto, 0] }),
    parte('cono', color, [0.48 * alto, 1.0 * alto, 7], { pos: [0, 2.0 * alto, 0] })
  ];
}

function posteLuz(alto = 2.6, color = 0xdfe7ef) {
  return [
    parte('cilindro', 0x2a2f38, [0.045, 0.06, alto, 8], { pos: [0, alto / 2, 0] }),
    parte('caja', color, [0.36, 0.14, 0.08], {
      pos: [0, alto + 0.03, 0],
      emisivo: true,
      emisivoIntensidad: 2.4
    })
  ];
}

function reflector(pos, rot = [0, 0, 0]) {
  return grupo('reflector', [
    parte('cilindro', 0x2a2f38, [0.06, 0.09, 2.9, 8], { pos: [0, 1.45, 0] }),
    parte('caja', 0x1b2028, [0.64, 0.42, 0.16], { pos: [0, 2.95, 0.04] }),
    parte('caja', 0xfff4d6, [0.52, 0.3, 0.03], {
      pos: [0, 2.95, 0.13],
      emisivo: true,
      emisivoIntensidad: 3.2,
      rol: 'reflector'
    }),
    parte('cono', 0x1b2028, [0.34, 0.22, 6], { pos: [0, 2.95, -0.1], rot: [Math.PI / 2, 0, 0] })
  ], { pos, rot, animacion: 'reflectores' });
}

function pantalla(ancho, alto, color, pos, rot = [0, 0, 0], id = 'pantalla') {
  return grupo(id, [
    parte('caja', 0x111319, [ancho + 0.08, alto + 0.08, 0.08]),
    parte('plano', color, [ancho, alto], {
      pos: [0, 0, 0.046],
      emisivo: true,
      emisivoIntensidad: 1.9,
      rol: 'pantalla'
    }),
    parte('caja', 0x1e2530, [0.08, 0.12, 0.08], { pos: [0, -(alto / 2 + 0.08), 0] })
  ], { pos, rot, animacion: 'pantalla' });
}

function aroLuz(pos) {
  return grupo('aro_luz', [
    parte('cilindro', 0x222222, [0.025, 0.025, 1.65, 8], { pos: [0, 0.825, 0] }),
    parte('toro', 0xf8f4e8, [0.34, 0.035, 7, 20], {
      pos: [0, 1.62, 0],
      emisivo: true,
      emisivoIntensidad: 2.8,
      rol: 'aro_luz'
    }),
    parte('cilindro', 0x222222, [0.16, 0.2, 0.04, 10], { pos: [0, 0.03, 0] })
  ], { pos, animacion: 'led' });
}

function microfono(pos) {
  return grupo('microfono', [
    parte('cilindro', 0x222222, [0.025, 0.035, 1.15, 8], { pos: [0, 0.575, 0] }),
    parte('cilindro', 0x2a2a2e, [0.14, 0.16, 0.04, 10], { pos: [0, 0.02, 0] }),
    parte('cilindro', 0x222222, [0.012, 0.012, 0.62, 6], {
      pos: [0.25, 1.14, 0],
      rot: [0, 0, Math.PI / 2.8]
    }),
    parte('cilindro', 0x33343a, [0.055, 0.04, 0.16, 10], {
      pos: [0.48, 1.28, 0],
      rot: [0, 0, 0.42]
    }),
    parte('esfera', 0x4a4d55, [0.06, 10, 8], { pos: [0.53, 1.34, 0], escala: [1, 0.9, 1] })
  ], { pos });
}

function banco(pos, rotY = 0) {
  return grupo('banco', [
    parte('caja', 0x6b4a2a, [1.45, 0.09, 0.34], { pos: [0, 0.42, 0] }),
    parte('caja', 0x5a3d22, [1.45, 0.38, 0.07], { pos: [0, 0.72, -0.16] }),
    parte('caja', 0x3a2816, [0.08, 0.42, 0.3], { pos: [-0.58, 0.21, 0] }),
    parte('caja', 0x3a2816, [0.08, 0.42, 0.3], { pos: [0.58, 0.21, 0] })
  ], { pos, rot: [0, rotY, 0] });
}

function goleo(ancho, alto, pos, color = 0xf2f2f2) {
  return grupo('arco', [
    parte('caja', color, [0.1, alto, 0.1], { pos: [-(ancho / 2), alto / 2, 0] }),
    parte('caja', color, [0.1, alto, 0.1], { pos: [ancho / 2, alto / 2, 0] }),
    parte('caja', color, [ancho + 0.1, 0.1, 0.1], { pos: [0, alto, 0] }),
    parte('caja', color, [ancho, 0.06, 0.06], { pos: [0, 0.03, 0] })
  ], { pos });
}

const POS_DETALLE = [-1.72, 1.11, -1.92];
const ROT_DETALLE = [0, 0.45, 0];

function detalle(id, partes) {
  return grupo(`detalle_${id}`, partes, { pos: POS_DETALLE, rot: ROT_DETALLE });
}

const VARIANTES_3D = {
  san_martin: detalle('san_martin', [
    parte('cilindro', 0x1f3a5f, [0.2, 0.21, 0.025, 14], { pos: [0, 0.012, 0] }),
    parte('cilindro', 0x1f3a5f, [0.1, 0.12, 0.14, 12], { pos: [0, 0.09, 0] }),
    parte('toro', 0xc9a24b, [0.11, 0.01, 6, 14], { pos: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0] }),
    parte('cono', 0xc9a24b, [0.035, 0.12, 6], { pos: [0.12, 0.16, 0], rot: [0, 0, -0.45] })
  ]),
  sarmiento: detalle('sarmiento', [
    parte('caja', 0x7a1f2b, [0.2, 0.025, 0.14], { pos: [-0.05, 0.025, 0], rot: [0, 0, 0.08] }),
    parte('caja', 0x7a1f2b, [0.2, 0.025, 0.14], { pos: [0.05, 0.025, 0], rot: [0, 0, -0.08] }),
    parte('caja', 0xf2e6c9, [0.17, 0.018, 0.12], { pos: [-0.05, 0.042, 0], rot: [0, 0, 0.08] }),
    parte('caja', 0xf2e6c9, [0.17, 0.018, 0.12], { pos: [0.05, 0.042, 0], rot: [0, 0, -0.08] })
  ]),
  guemes: detalle('guemes', [
    parte('caja', 0x6b1721, [0.25, 0.045, 0.17], { pos: [0, 0.025, 0] }),
    parte('caja', 0x9b2f35, [0.23, 0.04, 0.15], { pos: [0.01, 0.07, 0], rot: [0, 0.12, 0] }),
    parte('caja', 0xc9a24b, [0.22, 0.012, 0.14], { pos: [0, 0.095, 0], rot: [0, -0.1, 0] })
  ]),
  messi: detalle('messi', [
    parte('esfera', 0x6b4a2a, [0.075, 10, 8], { pos: [0, 0.075, 0], escala: [1, 0.85, 1] }),
    parte('cilindro', 0xc9a24b, [0.012, 0.012, 0.16, 6], { pos: [0.02, 0.16, 0.02], rot: [0.2, 0, -0.35], metal: true }),
    parte('cilindro', 0x2f5233, [0.035, 0.04, 0.2, 10], { pos: [-0.16, 0.1, 0.02] }),
    parte('cilindro', 0xc9a24b, [0.038, 0.038, 0.03, 10], { pos: [-0.16, 0.21, 0.02], metal: true })
  ]),
  dibu: detalle('dibu', [
    parte('caja', 0xf2e6c9, [0.09, 0.14, 0.035], { pos: [-0.08, 0.07, 0], rot: [0, 0, 0.15] }),
    parte('caja', 0xf2e6c9, [0.09, 0.14, 0.035], { pos: [0.08, 0.07, 0], rot: [0, 0, -0.15] }),
    parte('caja', 0x1f6b45, [0.075, 0.04, 0.04], { pos: [-0.08, 0.15, 0], rot: [0, 0, 0.15] }),
    parte('caja', 0x1f6b45, [0.075, 0.04, 0.04], { pos: [0.08, 0.15, 0], rot: [0, 0, -0.15] })
  ]),
  maradona: detalle('maradona', [
    parte('esfera', 0xf2e6c9, [0.11, 14, 10], { pos: [0, 0.11, 0] }),
    parte('esfera', 0x1a1a1a, [0.026, 6, 4], { pos: [0, 0.15, 0.1], escala: [1, 1, 0.35] }),
    parte('esfera', 0x1a1a1a, [0.024, 6, 4], { pos: [-0.09, 0.05, 0.05], escala: [1, 1, 0.35] }),
    parte('esfera', 0x1a1a1a, [0.022, 6, 4], { pos: [0.09, 0.05, 0.05], escala: [1, 1, 0.35] })
  ]),
  momo: detalle('momo', [
    parte('cilindro', 0x161616, [0.05, 0.06, 0.16, 10], { pos: [0, 0.08, 0] }),
    parte('esfera', 0x9aa0a6, [0.085, 10, 8], { pos: [0, 0.2, 0] }),
    parte('toro', 0x9aa0a6, [0.085, 0.008, 6, 14], { pos: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] })
  ]),
  spreen: detalle('spreen', [
    parte('caja', 0x171717, [0.3, 0.03, 0.1], { pos: [0, 0.03, 0] }),
    parte('caja', 0x2a2a2a, [0.26, 0.012, 0.07], { pos: [0, 0.05, 0] }),
    parte('caja', 0x38bdf8, [0.03, 0.008, 0.06], { pos: [-0.09, 0.058, 0] }),
    parte('caja', 0x38bdf8, [0.03, 0.008, 0.06], { pos: [0, 0.058, 0] }),
    parte('caja', 0x38bdf8, [0.03, 0.008, 0.06], { pos: [0.09, 0.058, 0] })
  ]),
  davoo: detalle('davoo', [
    parte('caja', 0x1f5a3a, [0.28, 0.18, 0.02], { pos: [0, 0.1, 0], rot: [-0.25, 0, 0] }),
    parte('caja', 0xf2e6c9, [0.2, 0.012, 0.008], { pos: [0, 0.13, 0.014], rot: [-0.25, 0, 0] }),
    parte('caja', 0xf2e6c9, [0.2, 0.012, 0.008], { pos: [0, 0.08, 0.024], rot: [-0.25, 0, 0] }),
    parte('cilindro', 0xc9a24b, [0.012, 0.012, 0.22, 6], { pos: [0, 0.02, 0.04], rot: [0, 0, Math.PI / 2] })
  ]),
  pinarello: detalle('pinarello', [
    parte('caja', 0x2a2a2e, [0.18, 0.1, 0.09], { pos: [0, 0.16, 0] }),
    parte('cilindro', 0x111111, [0.055, 0.06, 0.08, 10], { pos: [0, 0.16, 0.08], rot: [Math.PI / 2, 0, 0] }),
    parte('cilindro', 0x2a2a2e, [0.008, 0.012, 0.24, 6], { pos: [-0.06, 0.04, -0.02], rot: [0.2, 0, 0.2] }),
    parte('cilindro', 0x2a2a2e, [0.008, 0.012, 0.24, 6], { pos: [0.06, 0.04, -0.02], rot: [0.2, 0, -0.2] })
  ]),
  dross: detalle('dross', [
    parte('cilindro', 0x4a3a2a, [0.09, 0.11, 0.035, 10], { pos: [0, 0.02, 0] }),
    parte('cilindro', 0x4a3a2a, [0.022, 0.022, 0.22, 8], { pos: [0, 0.13, 0] }),
    parte('cilindro', 0xe8dfc3, [0.035, 0.04, 0.14, 8], { pos: [0, 0.29, 0] }),
    llama(0xffb35c, [0, 0.4, 0], 0.8)
  ]),
  pombero: detalle('pombero', [
    parte('cilindro', 0x4a3520, [0.018, 0.024, 0.34, 6], { pos: [0, 0.12, 0], rot: [0, 0, 0.55] }),
    parte('caja', 0x2f5a2a, [0.12, 0.012, 0.05], { pos: [0.09, 0.2, 0], rot: [0, 0, -0.4] }),
    parte('caja', 0x2f5a2a, [0.1, 0.01, 0.045], { pos: [-0.06, 0.11, 0.02], rot: [0, 0, 0.7] })
  ]),
  luz_mala: detalle('luz_mala', [
    parte('cilindro', 0x3a2a18, [0.08, 0.09, 0.04, 8], { pos: [0, 0.02, 0] }),
    parte('caja', 0x3a2a18, [0.12, 0.16, 0.12], { pos: [0, 0.12, 0] }),
    parte('esfera', 0xffd98a, [0.055, 8, 6], { pos: [0, 0.12, 0], emisivo: true, emisivoIntensidad: 1.8 }),
    parte('cono', 0x3a2a18, [0.09, 0.06, 8], { pos: [0, 0.23, 0] }),
    parte('toro', 0x3a2a18, [0.045, 0.008, 5, 10, Math.PI], { pos: [0, 0.26, 0] })
  ]),
  lobizon: detalle('lobizon', [
    parte('toro', 0x8a7a68, [0.1, 0.025, 6, 14], { pos: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0] }),
    parte('cilindro', 0x1e3a5f, [0.085, 0.085, 0.012, 14], { pos: [0, 0.03, 0] }),
    parte('cilindro', 0x8a7a68, [0.08, 0.09, 0.06, 12], { pos: [0, 0.045, 0] })
  ])
};

export const ESCENARIOS_3D = [
  {
    id: 'bodegon',
    nombre: 'Bodegón Porteño',
    fondo: 0x2b1a10,
    niebla: { color: 0x2b1a10, cerca: 4.2, lejos: 9.5 },
    pano: { color: 0x1f5a3a, textura: true },
    luces: [
      luz('ambiental', 0xffe0b6, { intensidad: 1.12 }),
      luz('principal', 0xffb066, { intensidad: 24 }),
      luz('puntual', 0xffb066, { color: 0xffb066, intensidad: 1.8, distancia: 4.5, pos: [-1.18, 1.85, -1.35], animacion: 'lampara' })
    ],
    props: [
      suelo(0x2b1a10),
      grupo('pared_fondo', [
        parte('caja', 0x2a1b12, [9, 3.4, 0.14], { pos: [0, 1.7, 0] }),
        parte('caja', 0x24160e, [9, 0.14, 0.18], { pos: [0, 0.2, 0.04] })
      ], { pos: [0, 0, -2.95] }),
      grupo('pared_lateral', [
        parte('caja', 0x24160e, [0.14, 3.4, 7], { pos: [0, 1.7, 0] })
      ], { pos: [-3.1, 0, -0.5] }),
      grupo('barra_bodegon', [
        parte('caja', 0x8d5a32, [2.3, 1.02, 0.56], { pos: [0, 0.51, 0] }),
        parte('caja', 0x5a361d, [2.55, 0.08, 0.72], { pos: [0, 1.06, 0] }),
        parte('cilindro', 0x2f5233, [0.045, 0.055, 0.3, 8], { pos: [-0.72, 1.25, 0] }),
        parte('cilindro', 0x7a1f2b, [0.045, 0.055, 0.34, 8], { pos: [-0.36, 1.27, 0] }),
        parte('cilindro', 0x8a6508, [0.04, 0.05, 0.26, 8], { pos: [0, 1.23, 0] }),
        parte('cilindro', 0x1e3a5f, [0.045, 0.055, 0.32, 8], { pos: [0.36, 1.26, 0] }),
        parte('cilindro', 0x3f2a18, [0.045, 0.055, 0.28, 8], { pos: [0.72, 1.24, 0] })
      ], { pos: [-1.55, 0, -2.1] }),
      grupo('cuadros_bodegon', [
        parte('caja', 0x8a6508, [0.6, 0.46, 0.05], { pos: [-1.15, 1.78, 0] }),
        parte('caja', 0x1e3a5f, [0.5, 0.36, 0.055], { pos: [-1.15, 1.78, 0.04] }),
        parte('caja', 0x8a6508, [0.46, 0.58, 0.05], { pos: [-0.42, 1.74, 0] }),
        parte('caja', 0x7a1f2b, [0.36, 0.48, 0.055], { pos: [-0.42, 1.74, 0.04] }),
        parte('caja', 0x8a6508, [0.7, 0.42, 0.05], { pos: [0.5, 1.8, 0] }),
        parte('caja', 0x2f5233, [0.6, 0.32, 0.055], { pos: [0.5, 1.8, 0.04] })
      ], { pos: [0, 0, -2.86] }),
      grupo('lampara_bodegon', [
        parte('cilindro', 0x120c08, [0.012, 0.012, 1.2, 6], { pos: [0, 2.56, 0] }),
        parte('cono', 0x3a2a16, [0.26, 0.24, 28, true], { pos: [0, 1.88, 0], emisivo: true, emisivoIntensidad: 0.32 }),
        parte('esfera', 0xffe6b8, [0.062, 16, 12], { pos: [0, 1.8, 0], emisivo: true, emisivoIntensidad: 3.2, rol: 'lampara' })
      ], { pos: [-1.18, 0, -1.35], animacion: 'lampara' }),
      grupo('estante_bodegon', [
        parte('caja', 0x2b1a10, [2.4, 0.06, 0.28], { pos: [0, 0.02, 0] }),
        parte('cilindro', 0x2f5233, [0.045, 0.055, 0.3, 8], { pos: [-0.8, 0.2, 0] }),
        parte('cilindro', 0x7a1f2b, [0.045, 0.055, 0.34, 8], { pos: [-0.55, 0.22, 0] }),
        parte('cilindro', 0x8a6508, [0.04, 0.05, 0.26, 8], { pos: [-0.3, 0.18, 0] }),
        parte('esfera', 0xc9a24b, [0.09, 8, 6], { pos: [0.9, 0.16, 0.02] })
      ], { pos: [-1.45, 2.02, -2.82] })
    ],
    particulas: {
      tipo: 'polvo',
      cantidad: 90,
      color: 0xffd9a0,
      tamano: 0.012,
      area: [4.5, 2.4, 3.5],
      centro: [0, 1.3, -1.8],
      velocidad: 0.035,
      opacidad: 0.34
    },
    animacionesAmbiente: ['lampara', 'polvo'],
    variantes: VARIANTES_3D
  },
  {
    id: 'cordillera',
    nombre: 'Cordillera de los Andes',
    fondo: 0x14263f,
    niebla: { color: 0x1b3048, cerca: 4.6, lejos: 11 },
    pano: { color: 0x1d4a33, textura: false },
    luces: [
      luz('ambiental', 0xbcd6f0, { intensidad: 0.72 }),
      luz('principal', 0xcfe4ff, { intensidad: 21 }),
      luz('puntual', 0xff7a2f, { intensidad: 2.8, distancia: 5.5, pos: [-1.75, 0.5, -2.45], animacion: 'fogon' })
    ],
    props: [
      suelo(0xdfe9f2),
      grupo('cordillera', [
        parte('cono', 0x2f455c, [1.35, 2.5, 5], { pos: [-2.8, 1.25, 0] }),
        parte('cono', 0xe8eef4, [0.48, 0.62, 5], { pos: [-2.8, 2.23, 0] }),
        parte('cono', 0x3a526b, [1.7, 3.0, 5], { pos: [-0.7, 1.5, -0.8] }),
        parte('cono', 0xe8eef4, [0.58, 0.72, 5], { pos: [-0.7, 2.66, -0.8] }),
        parte('cono', 0x2a3f55, [1.5, 2.75, 5], { pos: [1.6, 1.37, -0.4] }),
        parte('cono', 0xe8eef4, [0.52, 0.66, 5], { pos: [1.6, 2.42, -0.4] }),
        parte('cono', 0x344a63, [1.15, 2.1, 5], { pos: [3.3, 1.05, -1.2] }),
        parte('cono', 0xe8eef4, [0.42, 0.55, 5], { pos: [3.3, 1.9, -1.2] })
      ], { pos: [0, 0, -4.8] }),
      grupo('fogon', [
        parte('toro', 0x6f6f72, [0.42, 0.08, 5, 12], { pos: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0] }),
        parte('cilindro', 0x4a2c17, [0.05, 0.07, 0.65, 7], { pos: [0, 0.12, 0], rot: [0, 0, Math.PI / 2] }),
        parte('cilindro', 0x3a2110, [0.05, 0.07, 0.65, 7], { pos: [0, 0.12, 0], rot: [Math.PI / 3, 0, Math.PI / 2] }),
        llama(0xff8a3c, [0, 0.32, 0], 1.15),
        llama(0xffd06a, [-0.08, 0.27, 0.04], 0.7),
        llama(0xff5a1f, [0.09, 0.28, -0.03], 0.75)
      ], { pos: [-1.75, 0, -2.45], animacion: 'fogon' }),
      parte('esfera', 0xf3f4f6, [0.34, 14, 10], { pos: [-3.1, 2.7, -6.8], emisivo: true, emisivoIntensidad: 1.4 })
    ],
    particulas: {
      tipo: 'nieve',
      cantidad: 420,
      color: 0xffffff,
      tamano: 0.035,
      area: [8, 4.2, 7],
      centro: [0, 2.2, -2.5],
      velocidad: 0.75,
      opacidad: 0.85
    },
    animacionesAmbiente: ['fogon', 'nieve'],
    variantes: {}
  },
  {
    id: 'escuela',
    nombre: 'Salón del Cabildo',
    fondo: 0x2a1c12,
    niebla: { color: 0x2a1c12, cerca: 5, lejos: 12 },
    pano: { color: 0x1f3a2a, textura: false },
    luces: [
      luz('ambiental', 0xffe0b6, { intensidad: 0.92 }),
      luz('principal', 0xffc27a, { intensidad: 23 }),
      luz('puntual', 0xffb060, { intensidad: 2.2, distancia: 5, pos: [2.2, 1.1, -2.1], animacion: 'velas' })
    ],
    props: [
      suelo(0x4a382a),
      grupo('pared_cabildo', [
        parte('caja', 0x3b2b20, [8, 3.5, 0.18], { pos: [0, 1.75, -3.5] }),
        parte('caja', 0x5a4230, [8, 0.12, 0.22], { pos: [0, 0.24, -3.44] })
      ]),
      grupo('arcos_blancos', [
        grupo('arco_1', [
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [-0.52, 0.75, 0] }),
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [0.52, 0.75, 0] }),
          parte('toro', 0xf2e6c9, [0.52, 0.1, 6, 12, Math.PI], { pos: [0, 1.5, 0] })
        ], { pos: [0, 0, -3.35] }),
        grupo('arco_2', [
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [-0.52, 0.75, 0] }),
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [0.52, 0.75, 0] }),
          parte('toro', 0xf2e6c9, [0.52, 0.1, 6, 12, Math.PI], { pos: [0, 1.5, 0] })
        ], { pos: [-1.9, 0, -3.32] }),
        grupo('arco_3', [
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [-0.52, 0.75, 0] }),
          parte('cilindro', 0xf2e6c9, [0.1, 0.12, 1.5, 8], { pos: [0.52, 0.75, 0] }),
          parte('toro', 0xf2e6c9, [0.52, 0.1, 6, 12, Math.PI], { pos: [0, 1.5, 0] })
        ], { pos: [1.9, 0, -3.32] })
      ]),
      grupo('cuadros_cabildo', [
        parte('caja', 0x8a6508, [0.62, 0.46, 0.05], { pos: [-1.4, 2.2, -3.4] }),
        parte('caja', 0x1e3a5f, [0.52, 0.36, 0.055], { pos: [-1.4, 2.2, -3.36] }),
        parte('caja', 0x8a6508, [0.48, 0.58, 0.05], { pos: [1.4, 2.15, -3.4] }),
        parte('caja', 0x7a1f2b, [0.38, 0.48, 0.055], { pos: [1.4, 2.15, -3.36] })
      ]),
      grupo('velas_cabildo', [
        parte('cilindro', 0x4a3a2a, [0.09, 0.11, 0.9, 8], { pos: [2.05, 0.45, -2.1] }),
        ...vela(0.18).map((p) => ({ ...p, pos: [2.05 + p.pos[0], 0.9 + p.pos[1], -2.1 + p.pos[2]] })),
        parte('cilindro', 0x4a3a2a, [0.08, 0.1, 0.7, 8], { pos: [-2.35, 0.35, -2.4] }),
        ...vela(0.15).map((p) => ({ ...p, pos: [-2.35 + p.pos[0], 0.7 + p.pos[1], -2.4 + p.pos[2]] }))
      ], { animacion: 'velas' })
    ],
    particulas: {
      tipo: 'chispas',
      cantidad: 100,
      color: 0xffc46b,
      tamano: 0.018,
      area: [4, 2, 3],
      centro: [0, 1.1, -2.2],
      velocidad: 0.22,
      opacidad: 0.65
    },
    animacionesAmbiente: ['velas', 'chispas'],
    variantes: {}
  },
  {
    id: 'salta',
    nombre: 'Quebrada Salteña',
    fondo: 0x5c2418,
    niebla: { color: 0x7a3a24, cerca: 4.4, lejos: 10.5 },
    pano: { color: 0x7a1f2b, textura: true },
    luces: [
      luz('ambiental', 0xffd1a1, { intensidad: 0.88 }),
      luz('principal', 0xffb066, { intensidad: 22 }),
      luz('puntual', 0xff6a1f, { intensidad: 2.5, distancia: 5, pos: [-1.7, 0.5, -2.35], animacion: 'fogon' })
    ],
    props: [
      suelo(0x8a4528),
      grupo('cerros_saltenos', [
        parte('cono', 0x8f2f2a, [1.7, 2.2, 5], { pos: [-2.7, 1.1, -0.4] }),
        parte('cono', 0xc2662e, [1.35, 1.8, 5], { pos: [-1.35, 0.9, -1.2] }),
        parte('cono', 0x7a2a48, [1.5, 2.05, 5], { pos: [0.35, 1.02, -1.4] }),
        parte('cono', 0xd19a4a, [1.15, 1.6, 5], { pos: [1.75, 0.8, -0.9] }),
        parte('cono', 0x9b3b2e, [1.4, 1.9, 5], { pos: [3.15, 0.95, -0.2] })
      ], { pos: [0, 0, -4.4] }),
      grupo('fogon_salta', [
        parte('toro', 0x5f5f62, [0.4, 0.075, 5, 12], { pos: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0] }),
        parte('cilindro', 0x4a2c17, [0.045, 0.065, 0.6, 7], { pos: [0, 0.11, 0], rot: [0, 0, Math.PI / 2] }),
        llama(0xff8a3c, [0, 0.3, 0], 1.05),
        llama(0xffd06a, [-0.07, 0.24, 0.03], 0.65)
      ], { pos: [-1.7, 0, -2.35], animacion: 'fogon' }),
      grupo('ponchos_colgados', [
        parte('cilindro', 0x6b4a2a, [0.02, 0.02, 2.3, 6], { pos: [0, 1.8, 0], rot: [0, 0, Math.PI / 2] }),
        parte('caja', 0x8f2f2a, [0.42, 0.64, 0.03], { pos: [-0.8, 1.46, 0] }),
        parte('caja', 0xf2e6c9, [0.42, 0.06, 0.035], { pos: [-0.8, 1.62, 0] }),
        parte('caja', 0x2f5233, [0.38, 0.58, 0.03], { pos: [-0.22, 1.49, 0] }),
        parte('caja', 0xd19a4a, [0.38, 0.06, 0.035], { pos: [-0.22, 1.64, 0] }),
        parte('caja', 0x7a1f2b, [0.4, 0.6, 0.03], { pos: [0.4, 1.48, 0] }),
        parte('caja', 0xf2e6c9, [0.4, 0.06, 0.035], { pos: [0.4, 1.64, 0] })
      ], { pos: [1.45, 0, -2.75], animacion: 'ponchos' })
    ],
    particulas: {
      tipo: 'brasas',
      cantidad: 140,
      color: 0xff9a4a,
      tamano: 0.022,
      area: [5, 2.6, 4],
      centro: [0, 1.2, -2.3],
      velocidad: 0.26,
      opacidad: 0.7
    },
    animacionesAmbiente: ['fogon', 'brasas', 'ponchos'],
    variantes: {}
  },
  {
    id: 'lusail',
    nombre: 'Estadio de Noche',
    fondo: 0x071324,
    niebla: { color: 0x0b1b2f, cerca: 6, lejos: 14 },
    pano: { color: 0x165930, textura: true },
    luces: [
      luz('ambiental', 0xdbeafe, { intensidad: 0.82 }),
      luz('principal', 0xe0f2fe, { intensidad: 23 }),
      luz('puntual', 0xbfe4ff, { intensidad: 1.7, distancia: 7, pos: [2.6, 3.2, -1], animacion: 'reflectores' })
    ],
    props: [
      suelo(0x1b6b3a),
      grupo('lineas_estadio', [
        parte('caja', 0xf2f7f4, [7, 0.012, 0.05], { pos: [0, 0.025, -1.2] }),
        parte('caja', 0xf2f7f4, [7, 0.012, 0.05], { pos: [0, 0.025, 1.6] }),
        parte('toro', 0xf2f7f4, [0.9, 0.012, 6, 24], { pos: [0, 0.028, 0.2], rot: [Math.PI / 2, 0, 0] }),
        parte('caja', 0xf2f7f4, [0.05, 0.012, 2.8], { pos: [0, 0.025, 0.2] })
      ]),
      grupo('tribuna_oscura', [
        parte('caja', 0x0b1220, [9, 1.2, 0.7], { pos: [0, 0.6, 0] }),
        parte('caja', 0x101a2c, [9, 1.1, 0.7], { pos: [0, 1.65, -0.35] }),
        parte('caja', 0x15223a, [9, 1.0, 0.7], { pos: [0, 2.6, -0.7] }),
        parte('caja', 0x1b2a44, [9, 0.9, 0.7], { pos: [0, 3.45, -1.05] })
      ], { pos: [0, 0, -5.6] }),
      goleo(3.4, 1.5, [0, 0.05, -4.15]),
      reflector([-3.5, 0, -4.1], [0, 0.3, 0]),
      reflector([3.5, 0, -4.1], [0, -0.3, 0]),
      grupo('banco_suplentes', [
        parte('caja', 0x1e3a5f, [2.2, 0.1, 0.35], { pos: [0, 0.36, 0] }),
        parte('caja', 0x162a45, [2.2, 0.28, 0.06], { pos: [0, 0.55, -0.16] })
      ], { pos: [-2.1, 0, -3.1] })
    ],
    particulas: {
      tipo: 'flashes',
      cantidad: 110,
      color: 0xffffff,
      tamano: 0.03,
      area: [8, 2.8, 3],
      centro: [0, 1.6, -5],
      velocidad: 0.06,
      opacidad: 0.75
    },
    animacionesAmbiente: ['reflectores', 'flashes'],
    variantes: {}
  },
  {
    id: 'arco',
    nombre: 'Arco en Penales',
    fondo: 0x0c1b33,
    niebla: { color: 0x102443, cerca: 5.4, lejos: 12.5 },
    pano: { color: 0x133159, textura: false },
    luces: [
      luz('ambiental', 0xdbeafe, { intensidad: 0.92 }),
      luz('principal', 0xffffff, { intensidad: 23 }),
      luz('puntual', 0x93c5fd, { intensidad: 2, distancia: 6, pos: [2.4, 2.6, -1.4], animacion: 'reflectores' })
    ],
    props: [
      suelo(0x256b42),
      grupo('area_penal', [
        parte('caja', 0xf2f7f4, [5.4, 0.012, 0.05], { pos: [0, 0.026, -1.15] }),
        parte('caja', 0xf2f7f4, [0.05, 0.012, 2.6], { pos: [-2.7, 0.026, 0.15] }),
        parte('caja', 0xf2f7f4, [0.05, 0.012, 2.6], { pos: [2.7, 0.026, 0.15] }),
        parte('caja', 0xf2f7f4, [1.5, 0.012, 0.05], { pos: [0, 0.026, -0.8] }),
        parte('esfera', 0xf2e6c9, [0.05, 8, 6], { pos: [0, 0.06, 0.55] })
      ]),
      grupo('arco_penales', [
        parte('caja', 0xf5f5f5, [0.09, 1.7, 0.09], { pos: [-2.2, 0.85, 0] }),
        parte('caja', 0xf5f5f5, [0.09, 1.7, 0.09], { pos: [2.2, 0.85, 0] }),
        parte('caja', 0xf5f5f5, [4.5, 0.09, 0.09], { pos: [0, 1.7, 0] }),
        parte('caja', 0xf5f5f5, [4.4, 0.035, 0.035], { pos: [0, 0.95, 0] }),
        parte('caja', 0xe8eef4, [4.3, 1.5, 0.01], { pos: [0, 0.85, -0.12], transparente: true, opacidad: 0.18 })
      ], { pos: [0, 0, -3.5] }),
      grupo('tribuna_penales', [
        parte('caja', 0x0a1526, [10, 0.8, 0.6], { pos: [0, 0.4, 0] }),
        parte('caja', 0x0e1c31, [10, 0.8, 0.6], { pos: [0, 1.2, -0.3] }),
        parte('caja', 0x12223b, [10, 0.8, 0.6], { pos: [0, 2, -0.6] })
      ], { pos: [0, 0, -6.3] }),
      reflector([-3.8, 0, -3.6], [0, 0.4, 0]),
      reflector([3.8, 0, -3.6], [0, -0.4, 0])
    ],
    particulas: {
      tipo: 'flashes',
      cantidad: 130,
      color: 0xffffff,
      tamano: 0.035,
      area: [8, 3, 4],
      centro: [0, 1.8, -4],
      velocidad: 0.08,
      opacidad: 0.8
    },
    animacionesAmbiente: ['reflectores', 'flashes'],
    variantes: {}
  },
  {
    id: 'napoles',
    nombre: 'Potrero Barrial',
    fondo: 0x7d331d,
    niebla: { color: 0x8a4726, cerca: 4.8, lejos: 11 },
    pano: { color: 0x5c4028, textura: true },
    luces: [
      luz('ambiental', 0xffd8a8, { intensidad: 0.95 }),
      luz('principal', 0xffb066, { intensidad: 22 }),
      luz('puntual', 0xffc46b, { intensidad: 1.5, distancia: 5, pos: [-2.4, 1.8, -2.1], animacion: 'lampara' })
    ],
    props: [
      suelo(0x9a6538),
      grupo('pared_pintada', [
        parte('caja', 0x6b4a2a, [6.4, 2.1, 0.22], { pos: [0, 1.05, 0] }),
        parte('caja', 0x8f2f2a, [1.5, 1.5, 0.04], { pos: [-1.9, 1.15, 0.14] }),
        parte('caja', 0x2f5233, [1.3, 1.5, 0.04], { pos: [-0.3, 1.15, 0.14] }),
        parte('caja', 0xd19a4a, [1.5, 1.5, 0.04], { pos: [1.4, 1.15, 0.14] }),
        parte('caja', 0xf2e6c9, [4.8, 0.06, 0.05], { pos: [0, 0.42, 0.16] })
      ], { pos: [0, 0, -4.05] }),
      goleo(2.8, 1.25, [0, 0.04, -3.7]),
      grupo('bancos_potrero', [
        parte('caja', 0x6b4a2a, [2.4, 0.09, 0.32], { pos: [0, 0.42, 0] }),
        parte('caja', 0x3a2816, [0.09, 0.42, 0.3], { pos: [-0.9, 0.21, 0] }),
        parte('caja', 0x3a2816, [0.09, 0.42, 0.3], { pos: [0.9, 0.21, 0] })
      ], { pos: [-2.2, 0, -2.45] }),
      grupo('banderas_potrero', [
        parte('cilindro', 0x3a2816, [0.02, 0.025, 2.2, 6], { pos: [0, 1.1, 0] }),
        parte('caja', 0x8f2f2a, [0.5, 0.34, 0.02], { pos: [0.25, 1.95, 0] }),
        parte('caja', 0xf2e6c9, [0.5, 0.08, 0.025], { pos: [0.25, 1.86, 0] })
      ], { pos: [2.5, 0, -2.7], animacion: 'banderas' })
    ],
    particulas: {
      tipo: 'polvo',
      cantidad: 160,
      color: 0xe8c28a,
      tamano: 0.022,
      area: [7, 2.4, 5],
      centro: [0, 1.1, -2.2],
      velocidad: 0.09,
      opacidad: 0.48
    },
    animacionesAmbiente: ['lampara', 'polvo', 'banderas'],
    variantes: {}
  },
  {
    id: 'setup_momo',
    nombre: 'Estudio de Streaming',
    fondo: 0x121024,
    niebla: { color: 0x18132d, cerca: 5, lejos: 12 },
    pano: { color: 0x143d2c, textura: false },
    luces: [
      luz('ambiental', 0xe9d5ff, { intensidad: 0.9 }),
      luz('principal', 0xffd9f2, { intensidad: 22 }),
      luz('puntual', 0xa855f7, { intensidad: 2.2, distancia: 5.5, pos: [2.2, 1.7, -2.2], animacion: 'led' })
    ],
    props: [
      suelo(0x171a26),
      grupo('pared_estudio', [
        parte('caja', 0x1b1630, [7.5, 3.2, 0.18], { pos: [0, 1.6, -3.6] })
      ]),
      pantalla(1.45, 0.82, 0x7c3aed, [-1.2, 1.75, -3.35], [0, 0.12, 0], 'monitor_1'),
      pantalla(1.1, 0.7, 0xec4899, [0.75, 1.72, -3.3], [0, -0.18, 0], 'monitor_2'),
      pantalla(0.7, 0.42, 0x22d3ee, [1.9, 1.55, -3.15], [0, -0.35, 0], 'tablet'),
      grupo('tira_led', [
        parte('caja', 0x0b0b12, [5.6, 0.06, 0.06], { pos: [0, 2.7, -3.42] }),
        parte('caja', 0xa855f7, [5.5, 0.025, 0.025], { pos: [0, 2.66, -3.38], emisivo: true, emisivoIntensidad: 2.5, rol: 'led' })
      ], { animacion: 'led' }),
      microfono([-1.9, 0, -2.55]),
      aroLuz([2.15, 0, -2.35])
    ],
    particulas: {
      tipo: 'leds',
      cantidad: 80,
      color: 0xa855f7,
      tamano: 0.018,
      area: [6, 2.6, 3],
      centro: [0, 1.7, -2.8],
      velocidad: 0.05,
      opacidad: 0.6
    },
    animacionesAmbiente: ['led', 'pantalla', 'leds'],
    variantes: {}
  },
  {
    id: 'minecraft',
    nombre: 'Cuarto Gamer RGB',
    fondo: 0x0f172a,
    niebla: { color: 0x10172b, cerca: 4.8, lejos: 11.5 },
    pano: { color: 0x18181b, textura: false },
    luces: [
      luz('ambiental', 0xcffafe, { intensidad: 0.86 }),
      luz('principal', 0xe0f2fe, { intensidad: 22 }),
      luz('puntual', 0x22d3ee, { intensidad: 2.4, distancia: 5.5, pos: [-2, 1.8, -2.2], animacion: 'rgb' })
    ],
    props: [
      suelo(0x151922),
      grupo('pared_gamer', [
        parte('caja', 0x10141f, [7.5, 3.2, 0.18], { pos: [0, 1.6, -3.65] }),
        parte('caja', 0x22d3ee, [0.06, 2.8, 0.04], { pos: [-3.1, 1.5, -3.53], emisivo: true, emisivoIntensidad: 2.2, rol: 'led' }),
        parte('caja', 0xf43f5e, [0.06, 2.8, 0.04], { pos: [3.1, 1.5, -3.53], emisivo: true, emisivoIntensidad: 2.2, rol: 'led' })
      ]),
      pantalla(1.65, 0.9, 0x22d3ee, [-0.95, 1.78, -3.38], [0, 0.1, 0], 'monitor_gamer_1'),
      pantalla(1.25, 0.75, 0xf43f5e, [1.15, 1.7, -3.32], [0, -0.18, 0], 'monitor_gamer_2'),
      grupo('teclado_rgb', [
        parte('caja', 0x111111, [0.72, 0.035, 0.24], { pos: [0, 0.79, 0.58] }),
        parte('caja', 0x22d3ee, [0.68, 0.008, 0.2], { pos: [0, 0.812, 0.58], emisivo: true, emisivoIntensidad: 2.2, rol: 'led' })
      ], { animacion: 'rgb' }),
      microfono([-2.2, 0, -2.55]),
      aroLuz([2.25, 0, -2.3])
    ],
    particulas: {
      tipo: 'rgb',
      cantidad: 95,
      color: 0x22d3ee,
      tamano: 0.02,
      area: [6, 2.8, 3.5],
      centro: [0, 1.7, -2.8],
      velocidad: 0.06,
      opacidad: 0.65
    },
    animacionesAmbiente: ['rgb', 'pantalla', 'led'],
    variantes: {}
  },
  {
    id: 'bombonera',
    nombre: 'Vestuario y Palco',
    fondo: 0x0a1f44,
    niebla: { color: 0x102a52, cerca: 5.2, lejos: 12.5 },
    pano: { color: 0x1f5a3a, textura: true },
    luces: [
      luz('ambiental', 0xfff0c2, { intensidad: 0.92 }),
      luz('principal', 0xffe7a3, { intensidad: 23 }),
      luz('puntual', 0xfacc15, { intensidad: 1.7, distancia: 5.5, pos: [-2.2, 1.8, -2.1], animacion: 'lampara' })
    ],
    props: [
      suelo(0x6b4a2a),
      grupo('pared_vestuario', [
        parte('caja', 0x14263d, [8, 3.3, 0.18], { pos: [0, 1.65, -3.55] }),
        parte('caja', 0xfacc15, [7.4, 0.09, 0.05], { pos: [0, 2.7, -3.43], emisivo: true, emisivoIntensidad: 1.2 })
      ]),
      banco([-2.2, 0, -2.5], 0.2),
      banco([2.2, 0, -2.5], -0.2),
      grupo('pizarra_tactica', [
        parte('caja', 0x2a1b12, [2.1, 1.25, 0.07], { pos: [0, 1.25, 0] }),
        parte('plano', 0x1d4a33, [1.95, 1.1], { pos: [0, 1.25, 0.045] }),
        parte('caja', 0xf2e6c9, [1.7, 0.025, 0.01], { pos: [0, 0.82, 0.055], rot: [0, 0, 0.02] }),
        parte('caja', 0xf2e6c9, [1.7, 0.025, 0.01], { pos: [0, 1.45, 0.055], rot: [0, 0, -0.02] }),
        parte('esfera', 0xfacc15, [0.055, 8, 6], { pos: [-0.5, 1.2, 0.07] }),
        parte('toro', 0xf2e6c9, [0.36, 0.012, 6, 20], { pos: [0, 1.02, 0.065] }),
        parte('caja', 0xf2e6c9, [0.03, 0.03, 0.03], { pos: [0.45, 0.72, 0.065] })
      ], { pos: [0, 0, -3.38] }),
      grupo('lineas_vestuario', [
        parte('caja', 0xf2f7f4, [6, 0.012, 0.04], { pos: [0, 0.025, -0.9] }),
        parte('caja', 0xf2f7f4, [0.04, 0.012, 2.4], { pos: [-2.4, 0.025, 0.1] }),
        parte('caja', 0xf2f7f4, [0.04, 0.012, 2.4], { pos: [2.4, 0.025, 0.1] })
      ]),
      grupo('camisetas_colgadas', [
        parte('cilindro', 0x3a2816, [0.015, 0.015, 1.4, 6], { pos: [0, 1.85, 0], rot: [0, 0, Math.PI / 2] }),
        parte('caja', 0x1e3a5f, [0.34, 0.44, 0.025], { pos: [-0.42, 1.57, 0] }),
        parte('caja', 0xf2e6c9, [0.34, 0.44, 0.025], { pos: [0, 1.57, 0] }),
        parte('caja', 0x7a1f2b, [0.34, 0.44, 0.025], { pos: [0.42, 1.57, 0] })
      ], { pos: [2.4, 0, -3.42] })
    ],
    particulas: {
      tipo: 'polvo',
      cantidad: 80,
      color: 0xffe6a8,
      tamano: 0.016,
      area: [5, 2.2, 3.5],
      centro: [0, 1.3, -2.2],
      velocidad: 0.04,
      opacidad: 0.32
    },
    animacionesAmbiente: ['lampara', 'polvo'],
    variantes: {}
  },
  {
    id: 'cine',
    nombre: 'Set de YouTube',
    fondo: 0x1f1b24,
    niebla: { color: 0x241d29, cerca: 4.8, lejos: 11.5 },
    pano: { color: 0x1d5738, textura: false },
    luces: [
      luz('ambiental', 0xffe4f2, { intensidad: 0.9 }),
      luz('principal', 0xffffff, { intensidad: 23 }),
      luz('puntual', 0xf472b6, { intensidad: 2.2, distancia: 5.5, pos: [2.1, 1.7, -2.2], animacion: 'led' })
    ],
    props: [
      suelo(0x2a2028),
      grupo('fondo_set', [
        parte('caja', 0x2c2233, [7.5, 3.2, 0.18], { pos: [0, 1.6, -3.62] }),
        parte('caja', 0xf472b6, [0.09, 2.6, 0.04], { pos: [-2.8, 1.5, -3.5], emisivo: true, emisivoIntensidad: 1.8, rol: 'led' }),
        parte('caja', 0x22d3ee, [0.09, 2.6, 0.04], { pos: [2.8, 1.5, -3.5], emisivo: true, emisivoIntensidad: 1.8, rol: 'led' })
      ]),
      pantalla(1.35, 0.76, 0xec4899, [-1.25, 1.75, -3.38], [0, 0.14, 0], 'monitor_set'),
      pantalla(0.9, 0.55, 0x22d3ee, [0.55, 1.62, -3.34], [0, -0.1, 0], 'monitor_set_2'),
      grupo('camara_tripode', [
        parte('cilindro', 0x222222, [0.035, 0.055, 1.4, 8], { pos: [0, 0.7, 0] }),
        parte('cilindro', 0x222222, [0.045, 0.03, 0.9, 6], { pos: [0, 0.08, 0], rot: [0, 0, 0.5] }),
        parte('cilindro', 0x222222, [0.045, 0.03, 0.9, 6], { pos: [0, 0.08, 0], rot: [0, 0, -0.5] }),
        parte('caja', 0x111111, [0.42, 0.28, 0.3], { pos: [0, 1.5, 0] }),
        parte('cilindro', 0x111111, [0.11, 0.13, 0.16, 12], { pos: [0, 1.5, 0.22], rot: [Math.PI / 2, 0, 0] }),
        parte('esfera', 0x2f5233, [0.09, 10, 8], { pos: [0, 1.5, 0.31] })
      ], { pos: [-2.3, 0, -1.55], rot: [0, 0.45, 0] }),
      microfono([2.05, 0, -2.55]),
      aroLuz([-2.2, 0, -2.65])
    ],
    particulas: {
      tipo: 'flashes',
      cantidad: 70,
      color: 0xffe4f2,
      tamano: 0.022,
      area: [6, 2.5, 3],
      centro: [0, 1.7, -2.8],
      velocidad: 0.05,
      opacidad: 0.55
    },
    animacionesAmbiente: ['led', 'pantalla', 'flashes'],
    variantes: {}
  },
  {
    id: 'estudio_oscuro',
    nombre: 'Cuarto Oscuro',
    fondo: 0x09090b,
    niebla: { color: 0x121014, cerca: 2.8, lejos: 9 },
    pano: { color: 0x0f291c, textura: false },
    luces: [
      luz('ambiental', 0xfbbf24, { intensidad: 0.58 }),
      luz('principal', 0xffd08a, { intensidad: 20 }),
      luz('puntual', 0xffb04a, { intensidad: 2.6, distancia: 4.5, pos: [2.1, 1.1, -2.2], animacion: 'velas' })
    ],
    props: [
      suelo(0x141114),
      grupo('pared_oscura', [
        parte('caja', 0x0f0d10, [8, 3.4, 0.18], { pos: [0, 1.7, -3.6] }),
        parte('caja', 0x1a1216, [2.4, 0.1, 0.2], { pos: [0, 0.35, -3.45] })
      ]),
      grupo('velas_dross', [
        parte('cilindro', 0x2a1b12, [0.14, 0.16, 0.08, 10], { pos: [0, 0.04, 0] }),
        parte('cilindro', 0x2a1b12, [0.03, 0.03, 0.4, 8], { pos: [0, 0.24, 0] }),
        parte('cilindro', 0xe8dfc3, [0.05, 0.05, 0.18, 8], { pos: [0, 0.5, 0] }),
        llama(0xffb35c, [0, 0.63, 0], 0.9),
        parte('cilindro', 0xe8dfc3, [0.04, 0.04, 0.12, 8], { pos: [-0.3, 0.08, 0.05] }),
        llama(0xffb35c, [-0.3, 0.18, 0.05], 0.7),
        parte('cilindro', 0xe8dfc3, [0.035, 0.035, 0.09, 8], { pos: [0.32, 0.06, -0.04] }),
        llama(0xffb35c, [0.32, 0.14, -0.04], 0.65)
      ], { pos: [1.95, 0, -2.15], animacion: 'velas' }),
      grupo('estanteria_oscura', [
        parte('caja', 0x1a1216, [1.8, 0.06, 0.3], { pos: [0, 1.5, -3.42] }),
        parte('caja', 0x2a1b12, [0.16, 0.34, 0.2], { pos: [-0.6, 1.68, -3.42] }),
        parte('caja', 0x1e3a5f, [0.13, 0.28, 0.18], { pos: [-0.35, 1.65, -3.42] }),
        parte('caja', 0x7a1f2b, [0.12, 0.32, 0.18], { pos: [-0.1, 1.67, -3.42] })
      ]),
      grupo('niebla_baja', [
        parte('plano', 0x2a2a30, [7, 3], { pos: [0, 0.16, -1.8], rot: [-Math.PI / 2, 0, 0], transparente: true, opacidad: 0.22, rol: 'niebla' })
      ], { animacion: 'nieblaBaja' })
    ],
    particulas: {
      tipo: 'niebla',
      cantidad: 120,
      color: 0x8a8a96,
      tamano: 0.06,
      area: [7, 0.9, 4],
      centro: [0, 0.45, -2],
      velocidad: 0.05,
      opacidad: 0.22
    },
    animacionesAmbiente: ['velas', 'nieblaBaja', 'niebla'],
    variantes: {}
  },
  {
    id: 'monte',
    nombre: 'Monte Nocturno',
    fondo: 0x091c14,
    niebla: { color: 0x0c2318, cerca: 3.4, lejos: 10.5 },
    pano: { color: 0x224729, textura: true },
    luces: [
      luz('ambiental', 0xc7f9d8, { intensidad: 0.66 }),
      luz('principal', 0xd8ffe8, { intensidad: 20 }),
      luz('puntual', 0xbef264, { intensidad: 1.4, distancia: 4.5, pos: [-2.1, 1.4, -2.2], animacion: 'ramas' })
    ],
    props: [
      suelo(0x17301f),
      grupo('arboles_monte', [
        ...arbol(1.25, 0x17381f).map((p, i) => ({ ...p, pos: [-2.75 + p.pos[0], p.pos[1], -1.9 + p.pos[2]] })),
        ...arbol(1.55, 0x1c3a24).map((p) => ({ ...p, pos: [-1.65 + p.pos[0], p.pos[1], -3.1 + p.pos[2]] })),
        ...arbol(1.15, 0x14321c).map((p) => ({ ...p, pos: [1.55 + p.pos[0], p.pos[1], -2.4 + p.pos[2]] })),
        ...arbol(1.45, 0x17381f).map((p) => ({ ...p, pos: [2.85 + p.pos[0], p.pos[1], -1.4 + p.pos[2]] })),
        ...arbol(1.0, 0x102a18).map((p) => ({ ...p, pos: [0.4 + p.pos[0], p.pos[1], -4.2 + p.pos[2]] }))
      ], { animacion: 'ramas' }),
      grupo('luna_monte', [
        parte('esfera', 0xd8ffe8, [0.62, 16, 12], { pos: [0, 0, 0], emisivo: true, emisivoIntensidad: 2.2, rol: 'luna' })
      ], { pos: [-3.4, 3.1, -7.2], animacion: 'luna' }),
      grupo('tronco_monte', [
        parte('cilindro', 0x4a3520, [0.18, 0.22, 1.2, 7], { pos: [0, 0.18, 0], rot: [0, 0, Math.PI / 2] }),
        parte('esfera', 0x2f5a2a, [0.08, 6, 4], { pos: [0.5, 0.28, 0.1] })
      ], { pos: [1.5, 0, -1.55] })
    ],
    particulas: {
      tipo: 'luciernagas',
      cantidad: 110,
      color: 0xbef264,
      tamano: 0.026,
      area: [7, 2.6, 5],
      centro: [0, 1.2, -2.5],
      velocidad: 0.08,
      opacidad: 0.85
    },
    animacionesAmbiente: ['ramas', 'luciernagas', 'luna'],
    variantes: {}
  },
  {
    id: 'pampa_nocturna',
    nombre: 'Campo Abierto de Noche',
    fondo: 0x0b1320,
    niebla: { color: 0x101d2d, cerca: 3.6, lejos: 11 },
    pano: { color: 0x2c4a3e, textura: true },
    luces: [
      luz('ambiental', 0xbae6fd, { intensidad: 0.64 }),
      luz('principal', 0xbfe4ff, { intensidad: 20 }),
      luz('puntual', 0x9fffe0, { intensidad: 1.6, distancia: 5, pos: [2.4, 1.4, -3.2], animacion: 'luzFantasma' })
    ],
    props: [
      suelo(0x243b32),
      grupo('alambrado_pampa', [
        parte('cilindro', 0x3a2816, [0.055, 0.07, 1.1, 6], { pos: [-2.6, 0.55, 0] }),
        parte('cilindro', 0x3a2816, [0.055, 0.07, 1.1, 6], { pos: [-0.9, 0.55, 0] }),
        parte('cilindro', 0x3a2816, [0.055, 0.07, 1.1, 6], { pos: [0.8, 0.55, 0] }),
        parte('cilindro', 0x3a2816, [0.055, 0.07, 1.1, 6], { pos: [2.5, 0.55, 0] }),
        parte('caja', 0x6b6b6b, [5.2, 0.012, 0.012], { pos: [-0.05, 0.9, 0] }),
        parte('caja', 0x6b6b6b, [5.2, 0.012, 0.012], { pos: [-0.05, 0.6, 0] })
      ], { pos: [0, 0, -3.5] }),
      grupo('luz_fantasma', [
        parte('esfera', 0x9fffe0, [0.16, 12, 10], { pos: [0, 1.55, 0], emisivo: true, emisivoIntensidad: 3, rol: 'luzFantasma' }),
        parte('toro', 0x9fffe0, [0.26, 0.012, 6, 16], { pos: [0, 1.55, 0], rot: [Math.PI / 2, 0, 0], emisivo: true, emisivoIntensidad: 1.4 }),
        parte('esfera', 0x9fffe0, [0.035, 6, 4], { pos: [-0.3, 1.66, 0.02], emisivo: true, emisivoIntensidad: 1.8 }),
        parte('esfera', 0x9fffe0, [0.028, 6, 4], { pos: [0.26, 1.48, 0.04], emisivo: true, emisivoIntensidad: 1.8 })
      ], { pos: [1.8, 0, -5.2], animacion: 'luzFantasma', rol: 'luzFantasma' }),
      grupo('arbusto_pampa', [
        parte('esfera', 0x1a3024, [0.36, 8, 6], { pos: [0, 0.22, 0], escala: [1.3, 0.7, 1] }),
        parte('esfera', 0x223b2c, [0.24, 7, 5], { pos: [0.35, 0.18, 0.08] })
      ], { pos: [-2.2, 0, -2.1] })
    ],
    particulas: {
      tipo: 'estrellas',
      cantidad: 120,
      color: 0xbfe4ff,
      tamano: 0.02,
      area: [8, 3.4, 4],
      centro: [0, 2, -4.5],
      velocidad: 0.02,
      opacidad: 0.6
    },
    animacionesAmbiente: ['luzFantasma', 'estrellas', 'luna'],
    variantes: {}
  },
  {
    id: 'luna_llena',
    nombre: 'Rancho en Luna Llena',
    fondo: 0x111827,
    niebla: { color: 0x18202e, cerca: 3.2, lejos: 10.5 },
    pano: { color: 0x27382b, textura: true },
    luces: [
      luz('ambiental', 0xdde7f5, { intensidad: 0.72 }),
      luz('principal', 0xf3f4f6, { intensidad: 22 }),
      luz('puntual', 0xc9d8ef, { intensidad: 1.5, distancia: 6, pos: [2.4, 2.4, -2.5], animacion: 'luna' })
    ],
    props: [
      suelo(0x26352a),
      grupo('luna_llena', [
        parte('esfera', 0xf3f4f6, [1.35, 18, 14], { pos: [0, 0, 0], emisivo: true, emisivoIntensidad: 2.4, rol: 'luna' }),
        parte('toro', 0xdde7f5, [1.72, 0.03, 6, 22], { pos: [0, 0, 0], rot: [Math.PI / 2, 0, 0], emisivo: true, emisivoIntensidad: 0.9 })
      ], { pos: [-2.9, 3.4, -8.4], animacion: 'luna' }),
      grupo('rancho_lobizon', [
        parte('caja', 0x3a2816, [2.8, 1.5, 1.9], { pos: [0, 0.75, 0] }),
        parte('cono', 0x2a1b12, [2.25, 0.9, 4], { pos: [0, 1.9, 0], rot: [0, Math.PI / 4, 0] }),
        parte('caja', 0x1a1210, [0.45, 0.9, 0.05], { pos: [0, 0.45, 0.98] }),
        parte('caja', 0xffd98a, [0.3, 0.24, 0.02], { pos: [0.8, 0.85, 0.96], emisivo: true, emisivoIntensidad: 1.4 })
      ], { pos: [2.15, 0, -3.2] }),
      grupo('silueta_perro', [
        parte('esfera', 0x111111, [0.18, 8, 6], { pos: [0, 0.42, 0], escala: [1.4, 0.9, 1] }),
        parte('esfera', 0x111111, [0.13, 8, 6], { pos: [0.2, 0.62, 0] }),
        parte('cono', 0x111111, [0.06, 0.24, 5], { pos: [0.28, 0.76, 0], rot: [0, 0, -0.4], rol: 'hocico' }),
        parte('cono', 0x111111, [0.035, 0.14, 5], { pos: [0.15, 0.76, 0.05], rot: [0, 0, 0.2] }),
        parte('cono', 0x111111, [0.035, 0.14, 5], { pos: [0.24, 0.77, -0.05], rot: [0, 0, -0.2] }),
        parte('cilindro', 0x111111, [0.035, 0.045, 0.32, 5], { pos: [-0.22, 0.62, 0], rot: [0, 0, -0.9] }),
        parte('cilindro', 0x111111, [0.035, 0.045, 0.34, 5], { pos: [-0.08, 0.18, 0.08] }),
        parte('cilindro', 0x111111, [0.035, 0.045, 0.34, 5], { pos: [0.1, 0.18, 0.08] }),
        parte('cilindro', 0x111111, [0.035, 0.045, 0.34, 5], { pos: [-0.08, 0.18, -0.08] }),
        parte('cilindro', 0x111111, [0.035, 0.045, 0.34, 5], { pos: [0.1, 0.18, -0.08] })
      ], { pos: [-1.5, 0.62, -4.4], rot: [0, -0.45, 0], animacion: 'aullido' }),
      grupo('cerca_lobizon', [
        parte('cilindro', 0x3a2816, [0.045, 0.055, 0.95, 6], { pos: [-2.4, 0.475, 0] }),
        parte('cilindro', 0x3a2816, [0.045, 0.055, 0.95, 6], { pos: [-0.8, 0.475, 0] }),
        parte('cilindro', 0x3a2816, [0.045, 0.055, 0.95, 6], { pos: [0.8, 0.475, 0] }),
        parte('cilindro', 0x3a2816, [0.045, 0.055, 0.95, 6], { pos: [2.4, 0.475, 0] }),
        parte('caja', 0x4a3520, [5.1, 0.03, 0.03], { pos: [0, 0.72, 0] })
      ], { pos: [0, 0, -2.4] })
    ],
    particulas: {
      tipo: 'niebla',
      cantidad: 160,
      color: 0xaebfd4,
      tamano: 0.055,
      area: [8, 1.1, 5],
      centro: [0, 0.5, -2.6],
      velocidad: 0.04,
      opacidad: 0.28
    },
    animacionesAmbiente: ['luna', 'aullido', 'nieblaBaja', 'niebla'],
    variantes: {}
  }
];

export const ESCENARIOS_3D_POR_ID = Object.fromEntries(
  ESCENARIOS_3D.map((escenario) => [escenario.id, escenario])
);

export function obtenerEscenario3d(id) {
  return ESCENARIOS_3D_POR_ID[id] || ESCENARIOS_3D[0];
}

// Los 14 escenarios de rivales + el bodegón base.
export const IDS_ESPERADOS = Object.freeze([
  ...RIVALES.map((rival) => rival.escenarioId),
  'bodegon'
]);

function colorValido(valor) {
  return Number.isInteger(valor) && valor >= 0 && valor <= 0xffffff;
}

export function validarEscenarios3d(lista = ESCENARIOS_3D) {
  const errores = [];
  const ids = new Set();
  const requeridos = ['id', 'fondo', 'niebla', 'luces', 'props', 'particulas', 'animacionesAmbiente', 'pano', 'variantes'];

  if (!Array.isArray(lista) || lista.length !== 15) {
    errores.push(`Se esperaban 15 escenarios y hay ${Array.isArray(lista) ? lista.length : 0}`);
  }

  for (const escenario of lista) {
    if (!escenario || !escenario.id) {
      errores.push('Escenario sin id');
      continue;
    }
    if (ids.has(escenario.id)) errores.push(`Id repetido: ${escenario.id}`);
    ids.add(escenario.id);

    for (const clave of requeridos) {
      if (!(clave in escenario)) errores.push(`${escenario.id}: falta ${clave}`);
    }

    if (!colorValido(escenario.fondo)) errores.push(`${escenario.id}: fondo inválido`);
    if (!escenario.niebla || !colorValido(escenario.niebla.color)) {
      errores.push(`${escenario.id}: niebla inválida`);
    }
    if (!escenario.pano || !colorValido(escenario.pano.color)) {
      errores.push(`${escenario.id}: paño inválido`);
    }
    if (!Array.isArray(escenario.luces) || escenario.luces.length === 0) {
      errores.push(`${escenario.id}: sin luces`);
    } else {
      for (const l of escenario.luces) {
        if (!TIPOS_LUZ.includes(l.tipo)) errores.push(`${escenario.id}: luz desconocida ${l.tipo}`);
        if (!colorValido(l.color)) errores.push(`${escenario.id}: color de luz inválido`);
      }
      if (!escenario.luces.some((l) => l.tipo === 'principal')) {
        errores.push(`${escenario.id}: falta luz principal para la mesa`);
      }
    }
    if (!Array.isArray(escenario.props) || escenario.props.length === 0) {
      errores.push(`${escenario.id}: sin props`);
    } else {
      const revisar = (nodo, ruta) => {
        if (!nodo) return;
        if (Array.isArray(nodo.partes)) {
          for (const hijo of nodo.partes) revisar(hijo, `${ruta}/${nodo.id || 'grupo'}`);
          return;
        }
        if (!FORMAS_ESCENARIO.includes(nodo.forma)) {
          errores.push(`${escenario.id}/${ruta}: forma desconocida ${nodo.forma}`);
        }
        if (!Array.isArray(nodo.params)) {
          errores.push(`${escenario.id}/${ruta}: pieza sin params`);
        }
        if (!colorValido(nodo.color)) {
          errores.push(`${escenario.id}/${ruta}: color inválido`);
        }
      };
      for (const prop of escenario.props) revisar(prop, 'props');
    }
    if (escenario.particulas) {
      if (!TIPOS_PARTICULAS.includes(escenario.particulas.tipo)) {
        errores.push(`${escenario.id}: partículas desconocidas ${escenario.particulas.tipo}`);
      }
      if (!Number.isFinite(escenario.particulas.cantidad) || escenario.particulas.cantidad <= 0) {
        errores.push(`${escenario.id}: cantidad de partículas inválida`);
      }
    }
    if (!Array.isArray(escenario.animacionesAmbiente)) {
      errores.push(`${escenario.id}: animacionesAmbiente inválido`);
    }
    if (!escenario.variantes || typeof escenario.variantes !== 'object') {
      errores.push(`${escenario.id}: variantes inválidas`);
    }
  }

  for (const id of new Set(IDS_ESPERADOS)) {
    if (!ids.has(id)) errores.push(`Falta el escenario ${id}`);
  }
  for (const rival of RIVALES) {
    if (!ids.has(rival.escenarioId)) {
      errores.push(`${rival.id}: no tiene escenario 3D (${rival.escenarioId})`);
    }
  }
  if (ids.size === 15) {
    for (const [id, detalle] of Object.entries(VARIANTES_BODEGON)) {
      if (!ESCENARIOS_3D_POR_ID.bodegon.variantes[id]) {
        errores.push(`Bodegón: falta el detalle de ${id} (${detalle})`);
      }
    }
  }
  if (ESCENARIOS.length !== 15) {
    errores.push(`El registro 2D tiene ${ESCENARIOS.length} escenarios y se esperaban 15`);
  }

  return { ok: errores.length === 0, errores, total: lista.length };
}

// Contraste WCAG aproximado entre dos colores hexadecimales. Se usa en tests
// para garantizar que cartas y botones se lean sobre el fondo de cada escena.
export function luminanciaRelativa(colorHex) {
  const canal = (valor) => {
    const c = valor / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = canal((colorHex >> 16) & 255);
  const g = canal((colorHex >> 8) & 255);
  const b = canal(colorHex & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function calcularContraste(colorA, colorB) {
  const lA = luminanciaRelativa(colorA);
  const lB = luminanciaRelativa(colorB);
  const claro = Math.max(lA, lB);
  const oscuro = Math.min(lA, lB);
  return (claro + 0.05) / (oscuro + 0.05);
}

export function validarLegibilidadEscenarios(lista = ESCENARIOS_3D) {
  const errores = [];
  for (const escenario of lista) {
    const contrasteCarta = calcularContraste(COLOR_CARTA_3D, escenario.fondo);
    const contrasteBoton = calcularContraste(COLOR_TEXTO_BOTON_3D, COLOR_BOTON_3D);
    if (contrasteCarta < 4.5) {
      errores.push(`${escenario.id}: carta sobre fondo con contraste ${contrasteCarta.toFixed(2)} < 4.5`);
    }
    if (contrasteBoton < 4.5) {
      errores.push(`${escenario.id}: botón con contraste ${contrasteBoton.toFixed(2)} < 4.5`);
    }
  }
  return { ok: errores.length === 0, errores };
}
