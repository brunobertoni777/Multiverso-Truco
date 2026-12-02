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
  'nieblaBaja'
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
// __CONTINUA__
];
