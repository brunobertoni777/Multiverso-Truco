const svgMontanas = (color) =>
  `<svg class="escenario-capa" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M0 400 L140 180 L280 310 L430 140 L590 290 L720 190 L800 280 L800 400 Z" fill="${color}" opacity="0.45"/></svg>`;

const svgEstrellas = (color = '#fff3d6') =>
  `<svg class="escenario-capa escenario-capa-extra particula-animada" viewBox="0 0 800 400"><circle cx="120" cy="70" r="2" fill="${color}"/><circle cx="280" cy="45" r="2.5" fill="${color}"/><circle cx="540" cy="80" r="2" fill="${color}"/><circle cx="690" cy="55" r="2.5" fill="${color}"/></svg>`;

const svgBodegon =
  `<svg class="escenario-capa escenario-capa-extra" viewBox="0 0 800 400" preserveAspectRatio="xMidYMin slice"><rect x="40" y="28" width="170" height="44" rx="6" fill="#2b1a10" stroke="#c9a24b" stroke-width="2"/><text x="125" y="55" text-anchor="middle" fill="#f2e6c9" font-size="13" font-family="serif">Hoy: Milanesa Napolitana</text><circle cx="710" cy="60" r="26" fill="#f2e6c9" stroke="#c9a24b" stroke-width="4"/><line x1="710" y1="60" x2="710" y2="44" stroke="#2b1a10" stroke-width="2"/><line x1="710" y1="60" x2="722" y2="64" stroke="#7a1f2b" stroke-width="2"/></svg>`;

export const ESCENARIOS = [
  {
    id: 'bodegon',
    nombre: 'Bodegón Porteño',
    fondo: 'linear-gradient(180deg, #2b1a10 0%, #3d2415 55%, #1c100a 100%)',
    capas: [svgBodegon],
    pano: 'radial-gradient(circle at 50% 45%, #246844 0%, #1f5a3a 60%, #14432b 100%)',
    luz: 'radial-gradient(circle at 50% 30%, rgba(255, 243, 214, 0.16), transparent 62%)',
    ambiente: 'bodegon_murmullo',
    animacionAmbiente: 'humo-calido',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(122, 31, 43, 0.25), transparent 70%)'
  },
  {
    id: 'cordillera',
    nombre: 'Cordillera de los Andes',
    fondo: 'linear-gradient(180deg, #1b2f4a 0%, #3a5f7d 50%, #1c2833 100%)',
    capas: [svgMontanas('#dce8f2'), svgEstrellas('#ffffff')],
    pano: 'linear-gradient(180deg, #3b4d2b 0%, #2c3a20 100%)',
    luz: 'radial-gradient(circle at 50% 15%, rgba(220, 238, 255, 0.22), transparent 60%)',
    ambiente: 'viento_andino',
    animacionAmbiente: 'nieve',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(180, 60, 40, 0.28), transparent 70%)'
  },
  {
    id: 'escuela',
    nombre: 'Salón del Cabildo',
    fondo: 'linear-gradient(180deg, #4b382a 0%, #2f2218 100%)',
    capas: [`<svg class="escenario-capa" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M80 400 V160 A80 80 0 0 1 240 160 V400 M320 400 V160 A80 80 0 0 1 480 160 V400 M560 400 V160 A80 80 0 0 1 720 160 V400" fill="none" stroke="#f2e6c9" stroke-width="6" opacity="0.22"/></svg>`],
    pano: 'radial-gradient(circle at 50% 50%, #1f5a3a 0%, #123824 100%)',
    luz: 'radial-gradient(circle at 50% 25%, rgba(255, 220, 150, 0.20), transparent 60%)',
    ambiente: 'salon_vela',
    animacionAmbiente: 'chispas',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(160, 40, 30, 0.30), transparent 70%)'
  },
  {
    id: 'salta',
    nombre: 'Quebrada Salteña',
    fondo: 'linear-gradient(180deg, #7a2e22 0%, #b34f2c 45%, #2b1810 100%)',
    capas: [svgMontanas('#5c1f16')],
    pano: 'repeating-linear-gradient(90deg, #7a1f2b 0px, #7a1f2b 24px, #1e1815 24px, #1e1815 36px)',
    luz: 'radial-gradient(circle at 70% 20%, rgba(255, 170, 90, 0.22), transparent 60%)',
    ambiente: 'fogon_norte',
    animacionAmbiente: 'brasas',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(200, 50, 30, 0.32), transparent 70%)'
  },
  {
    id: 'lusail',
    nombre: 'Estadio de Noche',
    fondo: 'linear-gradient(180deg, #071324 0%, #0f2442 60%, #091a12 100%)',
    capas: [svgEstrellas('#e0f2fe')],
    pano: 'repeating-linear-gradient(90deg, #1b6b3a 0px, #1b6b3a 40px, #165930 40px, #165930 80px)',
    luz: 'radial-gradient(circle at 50% 10%, rgba(224, 242, 254, 0.25), transparent 65%)',
    ambiente: 'estadio_noche',
    animacionAmbiente: 'reflectores',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.25), transparent 70%)'
  },
  {
    id: 'arco',
    nombre: 'Arco en Penales',
    fondo: 'linear-gradient(180deg, #0c1b33 0%, #142c52 60%, #0d261a 100%)',
    capas: [`<svg class="escenario-capa" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M120 380 V90 H680 V380" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.28"/></svg>`],
    pano: 'radial-gradient(circle at 50% 50%, #1e4b85 0%, #133159 100%)',
    luz: 'radial-gradient(circle at 50% 15%, rgba(255, 255, 255, 0.22), transparent 60%)',
    ambiente: 'penales_tension',
    animacionAmbiente: 'flashes',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.30), transparent 70%)'
  },
  {
    id: 'napoles',
    nombre: 'Potrero Barrial',
    fondo: 'linear-gradient(180deg, #c25929 0%, #7d331d 55%, #2b1810 100%)',
    capas: [svgEstrellas('#fde68a')],
    pano: 'radial-gradient(circle at 50% 50%, #4d6b3c 0%, #5c4028 80%)',
    luz: 'radial-gradient(circle at 30% 20%, rgba(255, 190, 110, 0.24), transparent 60%)',
    ambiente: 'potrero_tarde',
    animacionAmbiente: 'polvo',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.30), transparent 70%)'
  },
  {
    id: 'setup_momo',
    nombre: 'Estudio de Streaming',
    fondo: 'linear-gradient(180deg, #121024 0%, #231942 60%, #0e0c1a 100%)',
    capas: [svgEstrellas('#a855f7')],
    pano: 'radial-gradient(circle at 50% 50%, #143d2c 0%, #0b241a 100%)',
    luz: 'radial-gradient(circle at 50% 20%, rgba(168, 85, 247, 0.22), transparent 65%)',
    ambiente: 'stream_hum',
    animacionAmbiente: 'leds',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.32), transparent 70%)'
  },
  {
    id: 'minecraft',
    nombre: 'Cuarto Gamer RGB',
    fondo: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #090d16 100%)',
    capas: [svgEstrellas('#22d3ee')],
    pano: 'radial-gradient(circle at 50% 50%, #18181b 0%, #09090b 100%)',
    luz: 'radial-gradient(circle at 50% 25%, rgba(34, 211, 238, 0.20), transparent 65%)',
    ambiente: 'gamer_rgb',
    animacionAmbiente: 'rgb',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.35), transparent 70%)'
  },
  {
    id: 'bombonera',
    nombre: 'Vestuario y Palco',
    fondo: 'linear-gradient(180deg, #0a1f44 0%, #102e63 55%, #071329 100%)',
    capas: [svgEstrellas('#facc15')],
    pano: 'radial-gradient(circle at 50% 50%, #1f5a3a 0%, #133b25 100%)',
    luz: 'radial-gradient(circle at 50% 20%, rgba(250, 204, 21, 0.16), transparent 60%)',
    ambiente: 'vestuario',
    animacionAmbiente: 'estatico',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.25), transparent 70%)'
  },
  {
    id: 'cine',
    nombre: 'Set de YouTube',
    fondo: 'linear-gradient(180deg, #1f1b24 0%, #2c2233 60%, #141118 100%)',
    capas: [svgEstrellas('#f472b6')],
    pano: 'radial-gradient(circle at 50% 50%, #1d5738 0%, #123824 100%)',
    luz: 'radial-gradient(circle at 50% 25%, rgba(255, 255, 255, 0.18), transparent 60%)',
    ambiente: 'set_aro',
    animacionAmbiente: 'estatico',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(236, 72, 153, 0.26), transparent 70%)'
  },
  {
    id: 'estudio_oscuro',
    nombre: 'Cuarto Oscuro',
    fondo: 'linear-gradient(180deg, #09090b 0%, #181014 60%, #050507 100%)',
    capas: [svgEstrellas('#fbbf24')],
    pano: 'radial-gradient(circle at 50% 50%, #0f291c 0%, #07140e 100%)',
    luz: 'radial-gradient(circle at 50% 35%, rgba(251, 191, 36, 0.14), transparent 55%)',
    ambiente: 'velas_suspenso',
    animacionAmbiente: 'niebla',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(153, 27, 27, 0.35), transparent 70%)'
  },
  {
    id: 'monte',
    nombre: 'Monte Nocturno',
    fondo: 'linear-gradient(180deg, #091c14 0%, #112e20 60%, #06120c 100%)',
    capas: [svgEstrellas('#bef264')],
    pano: 'radial-gradient(circle at 50% 50%, #224729 0%, #132917 100%)',
    luz: 'radial-gradient(circle at 75% 20%, rgba(220, 252, 231, 0.14), transparent 60%)',
    ambiente: 'monte_grillos',
    animacionAmbiente: 'luciernagas',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(163, 230, 53, 0.22), transparent 70%)'
  },
  {
    id: 'pampa_nocturna',
    nombre: 'Campo Abierto de Noche',
    fondo: 'linear-gradient(180deg, #0b1320 0%, #142233 60%, #0a1219 100%)',
    capas: [svgEstrellas('#93c5fd')],
    pano: 'radial-gradient(circle at 50% 50%, #2c4a3e 0%, #1a2e26 100%)',
    luz: 'radial-gradient(circle at 50% 30%, rgba(186, 230, 253, 0.18), transparent 60%)',
    ambiente: 'campo_viento',
    animacionAmbiente: 'luz_fantasma',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.28), transparent 70%)'
  },
  {
    id: 'luna_llena',
    nombre: 'Rancho en Luna Llena',
    fondo: 'linear-gradient(180deg, #111827 0%, #1f2937 55%, #0b0f17 100%)',
    capas: [`<svg class="escenario-capa" viewBox="0 0 800 400"><circle cx="650" cy="85" r="46" fill="#f3f4f6" opacity="0.28"/></svg>`],
    pano: 'radial-gradient(circle at 50% 50%, #27382b 0%, #162018 100%)',
    luz: 'radial-gradient(circle at 80% 20%, rgba(243, 244, 246, 0.20), transparent 60%)',
    ambiente: 'luna_aullido',
    animacionAmbiente: 'niebla',
    tilt: 'radial-gradient(circle at 50% 50%, rgba(220, 38, 38, 0.34), transparent 70%)'
  }
];

export function obtenerEscenario(id) {
  return ESCENARIOS.find(e => e.id === id) || ESCENARIOS[0];
}
