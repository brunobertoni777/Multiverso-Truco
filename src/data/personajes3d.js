// Registro de personajes 3D low-poly del rival.
// Todo es declarativo: cuerpo, paleta, accesorios, animaciones y tell.
// Agregar un personaje nuevo es agregar una entrada a PERSONAJES_3D.
// Las piezas de los accesorios usan primitivas procedurales (sin modelos ni
// texturas externas) y se ubican dentro de grupos animables conocidos.

export const EVENTOS_TELL = ['envido', 'truco', 'quiero', 'no_quiero'];

export const FORMAS_PARTE = [
  'esfera',
  'capsula',
  'caja',
  'cilindro',
  'cono',
  'toro',
  'plano'
];

function parte(forma, color, params, opciones = {}) {
  const {
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    escala = [1, 1, 1],
    ...resto
  } = opciones;
  return { forma, color, params, pos, rot, escala, ...resto };
}

function accesorio(id, nombre, padre, partes) {
  return { id, nombre, padre, partes };
}

const PALETA_BASE = {
  pielSombra: 0xb97c57,
  ojos: 0x2b1a10,
  boca: 0x7a3b2a,
  pantalon: 0x1a1a1a,
  zapatos: 0x111111,
  metal: 0xc9a24b,
  cuero: 0x3f2a18,
  claro: 0xf2e6c9,
  oscuro: 0x111111,
  acento: 0x9b2f35
};

function paleta(extra) {
  return { ...PALETA_BASE, ...extra };
}

const ANIMACIONES_BASE = {
  respiracion: 1,
  mirada: 1,
  canto: 1,
  festejo: 1,
  abatimiento: 1,
  tell: 1
};

const CUERPO_BASE = {
  altura: 1,
  ancho: 1,
  cabeza: 1,
  nariz: 1,
  hombros: 1,
  panza: 0,
  flotante: false,
  silueta: false,
  pelo: true,
  piernas: true,
  // Altura local del ancla del globo, medida desde el pivote de la cabeza.
  ancla: 0.56
};

export const PERSONAJES_3D = [
  {
    id: 'san_martin',
    nombre: 'Gral. San Martín',
    avatar: '⚔️',
    escala: 1.04,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0xd8d2c4,
      ropa: 0x1f3a5f,
      ropa2: 0x14263d,
      detalle: 0xc9a24b,
      acento: 0x9b2f35
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.04, cabeza: 1.03, nariz: 1.15, hombros: 1.04, ancla: 0.68 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 0.9, canto: 1.05 },
    accesorios: [
      accesorio('sombrero_epoca', 'Sombrero de época', 'cabeza', [
        parte('cilindro', 'ropa2', [0.27, 0.27, 0.022, 16], { pos: [0, 0.365, 0] }),
        parte('toro', 'detalle', [0.27, 0.008, 6, 20], { pos: [0, 0.365, 0], rot: [Math.PI / 2, 0, 0] }),
        parte('cilindro', 'ropa2', [0.14, 0.17, 0.2, 12], { pos: [0, 0.465, 0] }),
        parte('cilindro', 'metal', [0.171, 0.171, 0.04, 12], { pos: [0, 0.41, 0] }),
        parte('esfera', 'acento', [0.045, 8, 6], { pos: [0.17, 0.43, 0.04] }),
        parte('cono', 'detalle', [0.05, 0.17, 6], { pos: [0.17, 0.55, 0], rot: [0, 0, -0.35] })
      ]),
      accesorio('capa', 'Capa de campaña', 'cuerpo', [
        parte('cono', 'ropa2', [0.36, 0.78, 12, true], { pos: [0, 0.14, -0.18], rot: [0.04, 0, 0] }),
        parte('cilindro', 'detalle', [0.23, 0.23, 0.05, 12, true], { pos: [0, 0.49, 0] }),
        parte('caja', 'metal', [0.1, 0.035, 0.03], { pos: [-0.23, 0.47, 0.03] }),
        parte('caja', 'metal', [0.1, 0.035, 0.03], { pos: [0.23, 0.47, 0.03] })
      ])
    ],
    tell: {
      id: 'parpadeo_rapido',
      nombre: 'Parpadeo rápido',
      tipo: 'parpadeo',
      evento: 'envido',
      eventos: ['envido'],
      duracion: 950,
      intensidad: 1.2,
      descripcion: 'Parpadea rápido cuando miente un envido.'
    }
  },

  {
    id: 'sarmiento',
    nombre: 'Domingo F. Sarmiento',
    avatar: '📚',
    escala: 1.0,
    paleta: paleta({
      piel: 0xd9a77d,
      pelo: 0x2b1a10,
      ropa: 0x1b1b1b,
      ropa2: 0x3a3a3a,
      detalle: 0xf2e6c9,
      acento: 0x7a1f2b,
      libro: 0x8a2a2a
    }),
    cuerpo: { ...CUERPO_BASE, cabeza: 1.06, nariz: 1.25, hombros: 0.96 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.1, canto: 1.2, festejo: 1.1 },
    accesorios: [
      accesorio('levita', 'Levita y galera', 'cuerpo', [
        parte('caja', 'ropa', [0.17, 0.38, 0.05], { pos: [-0.11, -0.02, -0.1], rot: [0.08, 0, 0.08] }),
        parte('caja', 'ropa', [0.17, 0.38, 0.05], { pos: [0.11, -0.02, -0.1], rot: [0.08, 0, -0.08] }),
        parte('caja', 'ropa2', [0.07, 0.3, 0.025], { pos: [-0.08, 0.28, 0.13], rot: [0, 0, 0.18] }),
        parte('caja', 'ropa2', [0.07, 0.3, 0.025], { pos: [0.08, 0.28, 0.13], rot: [0, 0, -0.18] }),
        parte('esfera', 'metal', [0.018, 6, 4], { pos: [-0.07, 0.36, 0.15] }),
        parte('esfera', 'metal', [0.018, 6, 4], { pos: [0.07, 0.36, 0.15] })
      ]),
      accesorio('libro', 'Libro de civilización', 'manoIzq', [
        parte('caja', 'libro', [0.18, 0.05, 0.14], { pos: [0, 0, 0.05] }),
        parte('caja', 'claro', [0.155, 0.034, 0.125], { pos: [0.012, 0, 0.05] }),
        parte('caja', 'cuero', [0.018, 0.056, 0.14], { pos: [-0.085, 0, 0.05] })
      ]),
      accesorio('patillas', 'Patillas y bigote de época', 'cabeza', [
        parte('caja', 'pelo', [0.025, 0.1, 0.035], { pos: [-0.135, 0.1, 0.05] }),
        parte('caja', 'pelo', [0.025, 0.1, 0.035], { pos: [0.135, 0.1, 0.05] }),
        parte('caja', 'pelo', [0.065, 0.02, 0.025], { pos: [-0.03, 0.09, 0.172], rot: [0, 0, 0.16] }),
        parte('caja', 'pelo', [0.065, 0.02, 0.025], { pos: [0.03, 0.09, 0.172], rot: [0, 0, -0.16] })
      ])
    ],
    tell: {
      id: 'ajustar_libro',
      nombre: 'Ajustar el libro',
      tipo: 'objeto',
      objeto: 'libro',
      mano: 'izquierda',
      evento: 'truco',
      eventos: ['truco'],
      duracion: 1150,
      intensidad: 1.15,
      descripcion: 'Acomoda el libro cuando presiona con Truco.'
    }
  },

  {
    id: 'guemes',
    nombre: 'Martín Miguel de Güemes',
    avatar: '🐎',
    escala: 1.02,
    paleta: paleta({
      piel: 0xc98e63,
      pelo: 0x1a0f08,
      ropa: 0x7a1f2b,
      ropa2: 0x9b2f35,
      detalle: 0xc9a24b,
      acento: 0x2f5233
    }),
    cuerpo: { ...CUERPO_BASE, cabeza: 1.02, nariz: 1.05, hombros: 1.05, ancla: 0.62 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.05, canto: 1.1 },
    accesorios: [
      accesorio('poncho', 'Poncho salteño', 'cuerpo', [
        parte('cono', 'ropa', [0.43, 0.58, 12, true], { pos: [0, 0.22, 0] }),
        parte('cilindro', 'detalle', [0.36, 0.4, 0.035, 12, true], { pos: [0, 0.06, 0] }),
        parte('cilindro', 'ropa2', [0.32, 0.36, 0.035, 12, true], { pos: [0, 0.2, 0] }),
        parte('cilindro', 'detalle', [0.28, 0.32, 0.035, 12, true], { pos: [0, 0.34, 0] })
      ]),
      accesorio('sombrero_gaucho', 'Sombrero gaucho', 'cabeza', [
        parte('cilindro', 'cuero', [0.3, 0.3, 0.025, 16], { pos: [0, 0.36, 0] }),
        parte('cilindro', 'cuero', [0.14, 0.16, 0.17, 12], { pos: [0, 0.45, 0] }),
        parte('cilindro', 'detalle', [0.165, 0.165, 0.04, 12], { pos: [0, 0.4, 0] })
      ])
    ],
    tell: {
      id: 'acomodar_sombrero',
      nombre: 'Acomodar el sombrero',
      tipo: 'objeto',
      objeto: 'sombrero_gaucho',
      mano: 'derecha',
      evento: 'envido',
      eventos: ['envido'],
      duracion: 1050,
      intensidad: 1.1,
      descripcion: 'Se acomoda el sombrero antes de mentir el envido.'
    }
  },

  {
    id: 'messi',
    nombre: 'Lionel Messi',
    avatar: '🐐',
    escala: 0.96,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x3a2416,
      ropa: 0x8ec5e8,
      ropa2: 0xf2f2f2,
      pantalon: 0x1a1a1a,
      zapatos: 0x111111,
      detalle: 0x1f3a5f,
      acento: 0xc9a24b
    }),
    cuerpo: { ...CUERPO_BASE, altura: 0.98, cabeza: 1.08, nariz: 1.0, hombros: 0.92, piernas: true },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 0.8, canto: 0.9, festejo: 1.15 },
    accesorios: [
      accesorio('camiseta_deportiva', 'Camiseta lisa sin escudos', 'cuerpo', [
        parte('caja', 'ropa2', [0.045, 0.44, 0.025], { pos: [-0.12, 0.25, 0.19] }),
        parte('caja', 'ropa2', [0.045, 0.44, 0.025], { pos: [0, 0.25, 0.19] }),
        parte('caja', 'ropa2', [0.045, 0.44, 0.025], { pos: [0.12, 0.25, 0.19] }),
        parte('cilindro', 'ropa2', [0.065, 0.075, 0.04, 10], { pos: [-0.24, 0.43, 0], rot: [0, 0, 0.2] }),
        parte('cilindro', 'ropa2', [0.065, 0.075, 0.04, 10], { pos: [0.24, 0.43, 0], rot: [0, 0, -0.2] })
      ]),
      accesorio('botines', 'Botines lisos', 'raiz', [
        parte('caja', 'zapatos', [0.12, 0.06, 0.2], { pos: [-0.1, 0.045, 0.06] }),
        parte('caja', 'zapatos', [0.12, 0.06, 0.2], { pos: [0.1, 0.045, 0.06] })
      ])
    ],
    tell: {
      id: 'mirada_al_arco',
      nombre: 'Mirada al arco',
      tipo: 'cabeza',
      giro: [-0.04, 0.38, 0.05],
      evento: 'truco',
      eventos: ['truco'],
      duracion: 1000,
      intensidad: 1.0,
      descripcion: 'Mira al arco antes de definir el Truco.'
    }
  },

  {
    id: 'dibu',
    nombre: 'Dibu Martínez',
    avatar: '🧤',
    escala: 1.04,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x2b1a10,
      ropa: 0x2f5233,
      ropa2: 0x1f3a2a,
      detalle: 0xf2e6c9,
      acento: 0xc9a24b,
      guante: 0xf2f2f2
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.02, cabeza: 1.06, nariz: 1.0, hombros: 1.02 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.05, canto: 1.15, festejo: 1.2 },
    accesorios: [
      accesorio('camiseta_deportiva', 'Camiseta lisa sin escudos', 'cuerpo', [
        parte('caja', 'ropa2', [0.055, 0.42, 0.025], { pos: [-0.11, 0.25, 0.19] }),
        parte('caja', 'ropa2', [0.055, 0.42, 0.025], { pos: [0.11, 0.25, 0.19] }),
        parte('cilindro', 'ropa2', [0.065, 0.075, 0.04, 10], { pos: [-0.24, 0.43, 0], rot: [0, 0, 0.2] }),
        parte('cilindro', 'ropa2', [0.065, 0.075, 0.04, 10], { pos: [0.24, 0.43, 0], rot: [0, 0, -0.2] })
      ]),
      accesorio('guante_izq', 'Guante de arquero', 'manoIzq', [
        parte('esfera', 'guante', [0.075, 8, 6], { pos: [0, -0.01, 0.025], escala: [1, 1.15, 0.8] }),
        parte('caja', 'guante', [0.1, 0.075, 0.06], { pos: [0, -0.055, 0.02] }),
        parte('caja', 'detalle', [0.09, 0.018, 0.02], { pos: [0, -0.01, 0.065] })
      ]),
      accesorio('guante_der', 'Guante de arquero', 'manoDer', [
        parte('esfera', 'guante', [0.075, 8, 6], { pos: [0, -0.01, 0.025], escala: [1, 1.15, 0.8] }),
        parte('caja', 'guante', [0.1, 0.075, 0.06], { pos: [0, -0.055, 0.02] }),
        parte('caja', 'detalle', [0.09, 0.018, 0.02], { pos: [0, -0.01, 0.065] })
      ])
    ],
    tell: {
      id: 'baile_penal',
      nombre: 'Baile de penal',
      tipo: 'baile',
      evento: 'truco',
      eventos: ['truco'],
      duracion: 1250,
      intensidad: 1.2,
      descripcion: 'Se mueve como en un penal para intimidar.'
    }
  },

  {
    id: 'maradona',
    nombre: 'Diego Maradona',
    avatar: '🔟',
    escala: 0.98,
    paleta: paleta({
      piel: 0xc98e63,
      pelo: 0x1a0f08,
      ropa: 0x1f4f8a,
      ropa2: 0xf2f2f2,
      detalle: 0xc9a24b,
      acento: 0x7a1f2b,
      pelota: 0xf2e6c9
    }),
    cuerpo: { ...CUERPO_BASE, altura: 0.96, cabeza: 1.1, nariz: 1.1, hombros: 1.0, panza: 0.18 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.15, canto: 1.25, festejo: 1.25, abatimiento: 1.1 },
    accesorios: [
      accesorio('camiseta_generica', 'Camiseta genérica', 'cuerpo', [
        parte('caja', 'ropa2', [0.32, 0.09, 0.025], { pos: [0, 0.45, 0.19] }),
        parte('cilindro', 'ropa2', [0.07, 0.08, 0.045, 10], { pos: [-0.24, 0.42, 0], rot: [0, 0, 0.2] }),
        parte('cilindro', 'ropa2', [0.07, 0.08, 0.045, 10], { pos: [0.24, 0.42, 0], rot: [0, 0, -0.2] })
      ]),
      accesorio('pelo_rizado', 'Pelo rizado', 'cabeza', [
        parte('esfera', 'pelo', [0.09, 8, 6], { pos: [-0.13, 0.25, 0.02] }),
        parte('esfera', 'pelo', [0.1, 8, 6], { pos: [0, 0.29, 0.01] }),
        parte('esfera', 'pelo', [0.09, 8, 6], { pos: [0.13, 0.25, 0.02] }),
        parte('esfera', 'pelo', [0.075, 8, 6], { pos: [-0.16, 0.15, 0.04] }),
        parte('esfera', 'pelo', [0.075, 8, 6], { pos: [0.16, 0.15, 0.04] }),
        parte('esfera', 'pelo', [0.055, 7, 5], { pos: [-0.08, 0.33, 0.02] }),
        parte('esfera', 'pelo', [0.055, 7, 5], { pos: [0.08, 0.33, 0.02] }),
        parte('esfera', 'pelo', [0.05, 7, 5], { pos: [0, 0.35, 0.03] })
      ]),
      accesorio('pelota', 'Pelota de potrero', 'manoIzq', [
        parte('esfera', 'pelota', [0.095, 10, 8], { pos: [0, -0.015, 0.09] }),
        parte('esfera', 'oscuro', [0.022, 6, 4], { pos: [0, 0.065, 0.13] }),
        parte('esfera', 'oscuro', [0.02, 6, 4], { pos: [-0.055, 0.015, 0.15] }),
        parte('esfera', 'oscuro', [0.02, 6, 4], { pos: [0.055, 0.015, 0.15] }),
        parte('esfera', 'oscuro', [0.02, 6, 4], { pos: [-0.045, -0.06, 0.12] }),
        parte('esfera', 'oscuro', [0.02, 6, 4], { pos: [0.045, -0.06, 0.12] })
      ])
    ],
    tell: {
      id: 'piquito_pelota',
      nombre: 'Piquito a la pelota',
      tipo: 'objeto',
      objeto: 'pelota',
      mano: 'izquierda',
      evento: 'envido',
      eventos: ['envido'],
      duracion: 1100,
      intensidad: 1.25,
      descripcion: 'Le da un toque a la pelota cuando miente el envido.'
    }
  },

  {
    id: 'momo',
    nombre: 'Momo',
    avatar: '🎙️',
    escala: 1.0,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x3a2416,
      ropa: 0x1f3a5f,
      ropa2: 0x2f5233,
      detalle: 0xc9a24b,
      acento: 0x7a1f2b,
      auricular: 0x111111,
      microfono: 0x333333
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.0, cabeza: 1.06, nariz: 1.05, hombros: 1.0 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.0, canto: 1.15 },
    accesorios: [
      accesorio('auriculares', 'Auriculares de stream', 'cabeza', [
        parte('caja', 'auricular', [0.34, 0.03, 0.03], { pos: [0, 0.32, 0] }),
        parte('caja', 'detalle', [0.34, 0.008, 0.032], { pos: [0, 0.335, 0] }),
        parte('cilindro', 'auricular', [0.06, 0.06, 0.045, 10], { pos: [-0.19, 0.16, 0], rot: [0, 0, Math.PI / 2] }),
        parte('cilindro', 'auricular', [0.06, 0.06, 0.045, 10], { pos: [0.19, 0.16, 0], rot: [0, 0, Math.PI / 2] }),
        parte('toro', 'detalle', [0.062, 0.008, 6, 12], { pos: [-0.213, 0.16, 0], rot: [0, Math.PI / 2, 0] }),
        parte('toro', 'detalle', [0.062, 0.008, 6, 12], { pos: [0.213, 0.16, 0], rot: [0, Math.PI / 2, 0] }),
        parte('esfera', 'acento', [0.014, 6, 4], { pos: [-0.22, 0.16, 0.035] })
      ]),
      accesorio('microfono', 'Micrófono de mano', 'manoDer', [
        parte('cilindro', 'detalle', [0.016, 0.02, 0.13, 8], { pos: [0, 0.065, 0.03] }),
        parte('cilindro', 'microfono', [0.052, 0.038, 0.05, 10], { pos: [0, 0.125, 0.03] }),
        parte('esfera', 'microfono', [0.056, 10, 8], { pos: [0, 0.16, 0.03], escala: [1, 0.9, 1] }),
        parte('toro', 'detalle', [0.05, 0.007, 6, 12], { pos: [0, 0.1, 0.03], rot: [Math.PI / 2, 0, 0] })
      ])
    ],
    tell: {
      id: 'acomodar_microfono',
      nombre: 'Acomodar el micrófono',
      tipo: 'objeto',
      objeto: 'microfono',
      mano: 'derecha',
      evento: 'quiero',
      eventos: ['quiero'],
      duracion: 1100,
      intensidad: 1.1,
      descripcion: 'Acomoda el micrófono cuando acepta con un chamuyo.'
    }
  },

  {
    id: 'spreen',
    nombre: 'Spreen',
    avatar: '⚡',
    escala: 1.02,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x8a5a2b,
      ropa: 0x2a1b12,
      ropa2: 0x1f3a5f,
      detalle: 0x7a1f2b,
      acento: 0x39ff88,
      auricular: 0x111111,
      led: 0x39ff88
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.0, cabeza: 1.04, nariz: 1.0, hombros: 1.0 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.2, canto: 1.25, festejo: 1.2 },
    accesorios: [
      accesorio('auriculares_gamer', 'Headset gamer', 'cabeza', [
        parte('caja', 'auricular', [0.34, 0.035, 0.035], { pos: [0, 0.32, 0] }),
        parte('cilindro', 'auricular', [0.065, 0.065, 0.05, 10], { pos: [-0.19, 0.16, 0], rot: [0, 0, Math.PI / 2] }),
        parte('cilindro', 'auricular', [0.065, 0.065, 0.05, 10], { pos: [0.19, 0.16, 0], rot: [0, 0, Math.PI / 2] }),
        parte('esfera', 'led', [0.018, 6, 4], { pos: [0.22, 0.16, 0.03] }),
        parte('cilindro', 'auricular', [0.012, 0.012, 0.2, 6], { pos: [-0.16, 0.07, 0.1], rot: [0.2, 0, 0.75] }),
        parte('esfera', 'led', [0.016, 6, 4], { pos: [-0.08, 0.01, 0.18] })
      ])
    ],
    tell: {
      id: 'mirar_chat',
      nombre: 'Mirar el chat',
      tipo: 'cabeza',
      giro: [0.02, -0.48, -0.08],
      evento: 'truco',
      eventos: ['truco'],
      duracion: 900,
      intensidad: 1.15,
      descripcion: 'Mira de reojo al chat cuando miente el Truco.'
    }
  },

  {
    id: 'davoo',
    nombre: 'Davoo Xeneize',
    avatar: '💙',
    escala: 1.03,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x1a0f08,
      ropa: 0x1e3a5f,
      ropa2: 0x14263d,
      detalle: 0xf2e6c9,
      acento: 0xc9a24b,
      silbato: 0xc9a24b
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.02, cabeza: 1.05, nariz: 1.0, hombros: 1.02, panza: 0.1 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.05, canto: 1.1 },
    accesorios: [
      accesorio('buzo', 'Buzo con capucha', 'cuerpo', [
        parte('esfera', 'ropa2', [0.17, 8, 6], { pos: [0, 0.5, -0.12], escala: [1.25, 0.75, 1] }),
        parte('caja', 'detalle', [0.2, 0.1, 0.02], { pos: [0, 0.18, 0.2] }),
        parte('cilindro', 'detalle', [0.012, 0.012, 0.14, 6], { pos: [-0.06, 0.33, 0.19] }),
        parte('cilindro', 'detalle', [0.012, 0.012, 0.14, 6], { pos: [0.06, 0.33, 0.19] })
      ]),
      accesorio('silbato', 'Silbato de analista', 'manoDer', [
        parte('cilindro', 'silbato', [0.035, 0.04, 0.06, 8], { pos: [0, -0.02, 0.08], rot: [Math.PI / 2, 0, 0] }),
        parte('caja', 'oscuro', [0.05, 0.035, 0.04], { pos: [0, -0.02, 0.13] }),
        parte('toro', 'detalle', [0.035, 0.008, 6, 10], { pos: [0, 0.02, 0.03], rot: [Math.PI / 2, 0, 0] })
      ])
    ],
    tell: {
      id: 'sonar_silbato',
      nombre: 'Silbato táctico',
      tipo: 'objeto',
      objeto: 'silbato',
      mano: 'derecha',
      evento: 'envido',
      eventos: ['envido'],
      duracion: 1000,
      intensidad: 1.2,
      descripcion: 'Se lleva el silbato a la boca cuando miente el envido.'
    }
  },

  {
    id: 'pinarello',
    nombre: 'Jorge Pinarello (Te Lo Resumo)',
    avatar: '🎬',
    escala: 1.0,
    paleta: paleta({
      piel: 0xd8a37a,
      pelo: 0x2b1a10,
      ropa: 0x3a3a3a,
      ropa2: 0x1f3a5f,
      detalle: 0xc9a24b,
      acento: 0x7a1f2b,
      camara: 0x111111,
      lente: 0x2f5233
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.0, cabeza: 1.05, nariz: 1.0, hombros: 0.98 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 0.95, canto: 1.05, festejo: 1.1 },
    accesorios: [
      accesorio('anteojos', 'Anteojos de director', 'cabeza', [
        parte('toro', 'oscuro', [0.055, 0.012, 6, 12], { pos: [-0.07, 0.19, 0.165] }),
        parte('toro', 'oscuro', [0.055, 0.012, 6, 12], { pos: [0.07, 0.19, 0.165] }),
        parte('caja', 'oscuro', [0.05, 0.012, 0.012], { pos: [0, 0.19, 0.17] }),
        parte('caja', 'oscuro', [0.11, 0.012, 0.012], { pos: [-0.14, 0.19, 0.09], rot: [0, 0.55, 0] }),
        parte('caja', 'oscuro', [0.11, 0.012, 0.012], { pos: [0.14, 0.19, 0.09], rot: [0, -0.55, 0] })
      ]),
      accesorio('camara', 'Cámara de cine', 'manoDer', [
        parte('caja', 'camara', [0.17, 0.1, 0.09], { pos: [0, -0.015, 0.08] }),
        parte('cilindro', 'lente', [0.045, 0.045, 0.07, 10], { pos: [0, -0.015, 0.15], rot: [Math.PI / 2, 0, 0] }),
        parte('esfera', 'claro', [0.022, 6, 4], { pos: [0.055, 0.05, 0.08] }),
        parte('caja', 'detalle', [0.06, 0.025, 0.02], { pos: [0, 0.045, 0.08] })
      ])
    ],
    tell: {
      id: 'ajustar_camara',
      nombre: 'Ajustar la cámara',
      tipo: 'objeto',
      objeto: 'camara',
      mano: 'derecha',
      evento: 'quiero',
      eventos: ['quiero'],
      duracion: 1100,
      intensidad: 1.05,
      descripcion: 'Acomoda la cámara como si la escena fuera un plano.'
    }
  },

  {
    id: 'dross',
    nombre: 'Dross',
    avatar: '🕯️',
    escala: 1.05,
    paleta: paleta({
      piel: 0xbf8f6b,
      pelo: 0x111111,
      ropa: 0x1a1a1a,
      ropa2: 0x0d0d0d,
      detalle: 0x7a1f2b,
      acento: 0x8a1f2b,
      capucha: 0x151515,
      ojos: 0x8a1f2b
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.02, cabeza: 1.06, nariz: 1.05, hombros: 1.0 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 0.85, canto: 0.9, festejo: 0.9, abatimiento: 1.15 },
    accesorios: [
      accesorio('capucha_oscura', 'Capucha oscura', 'cabeza', [
        parte('esfera', 'capucha', [0.22, 10, 8], { pos: [0, 0.18, -0.08], escala: [1.12, 1.12, 0.72] }),
        parte('toro', 'capucha', [0.185, 0.025, 6, 12], { pos: [0, 0.18, 0.045] }),
        parte('cono', 'capucha', [0.28, 0.38, 10, true], { pos: [0, 0.12, -0.04], rot: [0, 0, 0] })
      ]),
      accesorio('capa_sombra', 'Capa de sombras', 'cuerpo', [
        parte('cono', 'ropa2', [0.36, 0.75, 10, true], { pos: [0, 0.15, -0.1] })
      ])
    ],
    tell: {
      id: 'mirada_oscuridad',
      nombre: 'Mirada desde la oscuridad',
      tipo: 'cabeza',
      giro: [0.2, 0, 0.06],
      escalaOjos: 0.72,
      evento: 'no_quiero',
      eventos: ['no_quiero'],
      duracion: 1200,
      intensidad: 1.15,
      descripcion: 'Baja la mirada y achica las pupilas cuando se esconde.'
    }
  },

  {
    id: 'pombero',
    nombre: 'El Pombero',
    avatar: '🌿',
    escala: 0.93,
    paleta: paleta({
      piel: 0x8a6a4a,
      pelo: 0x2b1a10,
      ropa: 0x2f5233,
      ropa2: 0x1e3a2a,
      detalle: 0xc9a24b,
      acento: 0x3f2a18,
      silbato: 0xc9a24b
    }),
    cuerpo: { ...CUERPO_BASE, altura: 0.96, cabeza: 1.02, nariz: 1.2, hombros: 0.9, ancla: 0.6 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.1, canto: 0.95, abatimiento: 1.1 },
    accesorios: [
      accesorio('sombrero_chico', 'Sombrero chico', 'cabeza', [
        parte('cilindro', 'cuero', [0.24, 0.24, 0.02, 12], { pos: [0, 0.355, 0] }),
        parte('cilindro', 'cuero', [0.12, 0.14, 0.12, 10], { pos: [0, 0.43, 0] }),
        parte('cilindro', 'detalle', [0.145, 0.145, 0.03, 10], { pos: [0, 0.39, 0] })
      ]),
      accesorio('silbato', 'Silbato del monte', 'manoDer', [
        parte('cilindro', 'silbato', [0.028, 0.035, 0.055, 8], { pos: [0, -0.02, 0.08], rot: [Math.PI / 2, 0, 0] }),
        parte('caja', 'oscuro', [0.045, 0.03, 0.035], { pos: [0, -0.02, 0.125] }),
        parte('toro', 'detalle', [0.03, 0.007, 6, 10], { pos: [0, 0.02, 0.03], rot: [Math.PI / 2, 0, 0] })
      ]),
      accesorio('barba_monte', 'Barba de monte', 'cabeza', [
        parte('cono', 'pelo', [0.12, 0.18, 8], { pos: [0, -0.02, 0.1], rot: [0.2, 0, 0] })
      ])
    ],
    tell: {
      id: 'silbido_del_monte',
      nombre: 'Silbido del monte',
      tipo: 'objeto',
      objeto: 'silbato',
      mano: 'derecha',
      evento: 'envido',
      eventos: ['envido'],
      duracion: 950,
      intensidad: 1.15,
      descripcion: 'Silba con el silbato cuando miente el envido.'
    }
  },

  {
    id: 'luz_mala',
    nombre: 'La Luz Mala',
    avatar: '👻',
    escala: 1.0,
    paleta: paleta({
      piel: 0x6a7a8a,
      pielSombra: 0x4a5a6a,
      pelo: 0x9ab0c0,
      ropa: 0x4a5a6a,
      ropa2: 0x2a3a4a,
      detalle: 0xaef2e0,
      acento: 0x9fffe0,
      luz: 0x9fffe0,
      ojos: 0xd8fff4,
      boca: 0x3a4a5a
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.0, cabeza: 1.0, nariz: 0.8, hombros: 0.95, flotante: true, silueta: true, piernas: false, ancla: 0.95 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 0.7, canto: 0.85, festejo: 0.9, abatimiento: 0.9 },
    accesorios: [
      accesorio('luz_flotante', 'Luz flotante', 'raiz', [
        parte('esfera', 'luz', [0.13, 12, 10], { pos: [0, 1.95, 0], emisivo: true, emisivoIntensidad: 2.6, luz: { color: 0x9fffe0, intensidad: 2.2, distancia: 3.2 } }),
        parte('toro', 'luz', [0.21, 0.012, 6, 16], { pos: [0, 1.95, 0], rot: [Math.PI / 2, 0, 0], emisivo: true, emisivoIntensidad: 1.2 }),
        parte('esfera', 'luz', [0.035, 6, 4], { pos: [-0.24, 2.02, 0.03], emisivo: true, emisivoIntensidad: 1.8 }),
        parte('esfera', 'luz', [0.028, 6, 4], { pos: [0.2, 1.88, 0.05], emisivo: true, emisivoIntensidad: 1.8 }),
        parte('esfera', 'luz', [0.022, 6, 4], { pos: [0.08, 2.12, -0.04], emisivo: true, emisivoIntensidad: 1.8 })
      ])
    ],
    tell: {
      id: 'parpadeo_luz',
      nombre: 'Parpadeo de luz',
      tipo: 'luz',
      evento: 'no_quiero',
      eventos: ['no_quiero'],
      duracion: 1050,
      intensidad: 1.35,
      descripcion: 'La luz parpadea cuando se desvanece con un No Quiero.'
    }
  },

  {
    id: 'lobizon',
    nombre: 'El Lobizón',
    avatar: '🐺',
    escala: 1.1,
    paleta: paleta({
      piel: 0x6b4a2f,
      pielSombra: 0x4a3422,
      pelo: 0x3a2416,
      ropa: 0x2b1a10,
      ropa2: 0x1a0f08,
      detalle: 0xc9a24b,
      acento: 0xd9c04a,
      garras: 0xe8d8b5,
      ojos: 0xd9c04a
    }),
    cuerpo: { ...CUERPO_BASE, altura: 1.02, cabeza: 1.12, nariz: 1.3, hombros: 1.1 },
    animaciones: { ...ANIMACIONES_BASE, respiracion: 1.25, canto: 1.2, festejo: 1.25, abatimiento: 1.05 },
    accesorios: [
      accesorio('orejas_lobo', 'Orejas de lobo', 'cabeza', [
        parte('cono', 'pelo', [0.065, 0.18, 6], { id: 'oreja_izq', pos: [-0.11, 0.32, 0], rot: [0, 0, 0.28] }),
        parte('cono', 'pielSombra', [0.035, 0.1, 5], { id: 'oreja_izq_interna', pos: [-0.11, 0.32, 0.025], rot: [0, 0, 0.28] }),
        parte('cono', 'pelo', [0.065, 0.18, 6], { id: 'oreja_der', pos: [0.11, 0.32, 0], rot: [0, 0, -0.28] }),
        parte('cono', 'pielSombra', [0.035, 0.1, 5], { id: 'oreja_der_interna', pos: [0.11, 0.32, 0.025], rot: [0, 0, -0.28] })
      ]),
      accesorio('hocico', 'Hocico y colmillos', 'cabeza', [
        parte('esfera', 'piel', [0.095, 8, 6], { pos: [0, 0.1, 0.17], escala: [1, 0.72, 1.2] }),
        parte('esfera', 'oscuro', [0.035, 6, 4], { pos: [0, 0.11, 0.27] }),
        parte('cono', 'garras', [0.016, 0.05, 5], { pos: [-0.045, 0.06, 0.25], rot: [Math.PI, 0, 0] }),
        parte('cono', 'garras', [0.016, 0.05, 5], { pos: [0.045, 0.06, 0.25], rot: [Math.PI, 0, 0] })
      ]),
      accesorio('garras_izq', 'Garras', 'manoIzq', [
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [-0.03, -0.055, 0.02], rot: [Math.PI, 0, 0] }),
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [0, -0.06, 0.025], rot: [Math.PI, 0, 0] }),
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [0.03, -0.055, 0.02], rot: [Math.PI, 0, 0] })
      ]),
      accesorio('garras_der', 'Garras', 'manoDer', [
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [-0.03, -0.055, 0.02], rot: [Math.PI, 0, 0] }),
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [0, -0.06, 0.025], rot: [Math.PI, 0, 0] }),
        parte('cono', 'garras', [0.018, 0.07, 5], { pos: [0.03, -0.055, 0.02], rot: [Math.PI, 0, 0] })
      ]),
      accesorio('cola_lobo', 'Cola', 'cuerpo', [
        parte('capsula', 'pelo', [0.045, 0.28, 4, 8], { pos: [0.26, 0.08, -0.16], rot: [0.7, 0, -0.7] })
      ])
    ],
    tell: {
      id: 'orejas_alerta',
      nombre: 'Orejas alerta',
      tipo: 'orejas',
      evento: 'truco',
      eventos: ['truco'],
      duracion: 950,
      intensidad: 1.3,
      descripcion: 'Las orejas se erizan cuando presiona con Truco.'
    }
  }
];

export const PERSONAJE_3D_POR_ID = Object.fromEntries(
  PERSONAJES_3D.map((personaje) => [personaje.id, personaje])
);

export function obtenerPersonaje3D(id) {
  return PERSONAJE_3D_POR_ID[id] || PERSONAJES_3D[0];
}

export function validarPersonajes3d(lista = PERSONAJES_3D) {
  const errores = [];
  const ids = new Set();
  const tells = new Set();

  if (!Array.isArray(lista) || lista.length !== 14) {
    errores.push(`Se esperaban 14 personajes y hay ${Array.isArray(lista) ? lista.length : 0}`);
  }

  for (const personaje of lista) {
    if (!personaje || !personaje.id) {
      errores.push('Personaje sin id');
      continue;
    }
    if (ids.has(personaje.id)) errores.push(`Id repetido: ${personaje.id}`);
    ids.add(personaje.id);

    if (!personaje.nombre) errores.push(`${personaje.id}: falta nombre`);
    if (!personaje.paleta || typeof personaje.paleta.piel !== 'number') {
      errores.push(`${personaje.id}: falta paleta.piel`);
    }
    if (!personaje.cuerpo) errores.push(`${personaje.id}: falta cuerpo`);
    if (!Array.isArray(personaje.accesorios) || personaje.accesorios.length === 0) {
      errores.push(`${personaje.id}: sin accesorios`);
    }
    if (!personaje.tell || !personaje.tell.id || !personaje.tell.tipo) {
      errores.push(`${personaje.id}: tell incompleto`);
    } else {
      if (tells.has(personaje.tell.id)) errores.push(`Tell repetido: ${personaje.tell.id}`);
      tells.add(personaje.tell.id);
      const eventos = personaje.tell.eventos || [personaje.tell.evento];
      if (
        !Array.isArray(eventos) ||
        eventos.length === 0 ||
        !eventos.every((evento) => EVENTOS_TELL.includes(evento))
      ) {
        errores.push(`${personaje.id}: el tell no está atado a eventos válidos`);
      }
    }
    if (!personaje.animaciones) errores.push(`${personaje.id}: faltan animaciones`);

    for (const acc of personaje.accesorios || []) {
      if (!acc.id || !acc.padre || !Array.isArray(acc.partes)) {
        errores.push(`${personaje.id}: accesorio inválido`);
        continue;
      }
      for (const pieza of acc.partes) {
        if (!FORMAS_PARTE.includes(pieza.forma)) {
          errores.push(`${personaje.id}/${acc.id}: forma desconocida ${pieza.forma}`);
        }
        if (!Array.isArray(pieza.params)) {
          errores.push(`${personaje.id}/${acc.id}: pieza sin params`);
        }
      }
    }
  }

  return { ok: errores.length === 0, errores, total: lista.length };
}
