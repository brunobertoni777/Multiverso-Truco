const COLORES_PALO = {
  espada: '#1e3a5f',
  basto: '#2f5233',
  oro: '#b8860b',
  copa: '#7a1f2b'
};

function iconoPalo(palo, x, y, s = 1) {
  const c = COLORES_PALO[palo] || '#2b1a10';
  if (palo === 'espada') {
    return `<g transform="translate(${x},${y}) scale(${s})">
      <path d="M0,-12 L3,-3 L2,7 L-2,7 L-3,-3 Z" fill="${c}"/>
      <rect x="-6" y="6" width="12" height="2.2" rx="1" fill="#c9a24b"/>
      <rect x="-1.5" y="8" width="3" height="4" fill="#2b1a10"/>
    </g>`;
  }
  if (palo === 'basto') {
    return `<g transform="translate(${x},${y}) scale(${s})">
      <path d="M-3,-11 C-4,-4 -3,6 -2,11 L2,11 C3,6 4,-4 3,-11 Z" fill="${c}"/>
      <circle cx="-3" cy="-3" r="1.5" fill="#4a2c17"/>
      <circle cx="3" cy="2" r="1.5" fill="#4a2c17"/>
    </g>`;
  }
  if (palo === 'oro') {
    return `<g transform="translate(${x},${y}) scale(${s})">
      <circle cx="0" cy="0" r="8.5" fill="#d4af37" stroke="#8a6508" stroke-width="1.5"/>
      <circle cx="0" cy="0" r="4.5" fill="none" stroke="#fff3d6" stroke-width="1"/>
    </g>`;
  }
  // copa
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M-7,-9 H7 L5,1 C4,4 -4,4 -5,1 Z" fill="${c}"/>
    <rect x="-1.5" y="3" width="3" height="6" fill="#c9a24b"/>
    <rect x="-5" y="9" width="10" height="2.5" rx="1" fill="#c9a24b"/>
  </g>`;
}

const PLANTILLAS_POS = {
  1: [[50, 70, 1.8]],
  2: [[50, 44, 1.15], [50, 96, 1.15]],
  3: [[50, 38, 1.05], [50, 70, 1.05], [50, 102, 1.05]],
  4: [[35, 44, 1.0], [65, 44, 1.0], [35, 96, 1.0], [65, 96, 1.0]],
  5: [[35, 42, 0.95], [65, 42, 0.95], [50, 70, 0.95], [35, 98, 0.95], [65, 98, 0.95]],
  6: [[35, 38, 0.9], [65, 38, 0.9], [35, 70, 0.9], [65, 70, 0.9], [35, 102, 0.9], [65, 102, 0.9]],
  7: [[35, 36, 0.85], [65, 36, 0.85], [50, 53, 0.85], [35, 72, 0.85], [65, 72, 0.85], [35, 102, 0.85], [65, 102, 0.85]]
};

function esBrava(palo, numero) {
  return (numero === 1 && (palo === 'espada' || palo === 'basto')) ||
         (numero === 7 && (palo === 'espada' || palo === 'oro'));
}

export function dibujarCarta(palo, numero) {
  const brava = esBrava(palo, numero);
  const color = COLORES_PALO[palo] || '#2b1a10';
  const marco = brava
    ? `<rect x="4" y="4" width="92" height="132" rx="7" fill="none" stroke="#c9a24b" stroke-width="2.5"/>
       <rect x="7" y="7" width="86" height="126" rx="5" fill="none" stroke="#c9a24b" stroke-width="0.8" stroke-dasharray="3 2"/>`
    : `<rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke="#2b1a10" stroke-width="0.8" opacity="0.35"/>`;

  let centro = '';
  if (numero >= 10) {
    const titulo = numero === 10 ? 'SOTA' : numero === 11 ? 'CABALLO' : 'REY';
    const corona = numero === 12 ? '<path d="M38,44 L44,35 L50,42 L56,35 L62,44 Z" fill="#c9a24b"/>' : '';
    centro = `
      <rect x="24" y="32" width="52" height="76" rx="5" fill="#e8d8b5" stroke="${color}" stroke-width="1.5"/>
      ${corona}
      <circle cx="50" cy="58" r="10" fill="${color}" opacity="0.85"/>
      <path d="M34,94 C34,76 66,76 66,94 Z" fill="${color}" opacity="0.85"/>
      <text x="50" y="104" text-anchor="middle" font-size="7" font-weight="700" fill="#2b1a10">${titulo}</text>
      ${iconoPalo(palo, 70, 42, 0.55)}
    `;
  } else {
    const pts = PLANTILLAS_POS[numero] || PLANTILLAS_POS[1];
    centro = pts.map(([x, y, s]) => iconoPalo(palo, x, y, s)).join('');
  }

  return `<svg viewBox="0 0 100 140" class="w-full h-full block" aria-hidden="true">
    <rect x="1" y="1" width="98" height="138" rx="9" fill="#f6ecd4" stroke="${brava ? '#c9a24b' : '#2b1a10'}" stroke-width="${brava ? '2.5' : '1.5'}"/>
    ${marco}
    <text x="11" y="21" font-size="14" font-weight="800" fill="${color}" font-family="Inter, sans-serif">${numero}</text>
    ${iconoPalo(palo, 15, 31, 0.48)}
    <g transform="rotate(180 50 70)">
      <text x="11" y="21" font-size="14" font-weight="800" fill="${color}" font-family="Inter, sans-serif">${numero}</text>
      ${iconoPalo(palo, 15, 31, 0.48)}
    </g>
    ${centro}
  </svg>`;
}

export function dibujarDorso() {
  return `<svg viewBox="0 0 100 140" class="w-full h-full block" aria-hidden="true">
    <rect x="1" y="1" width="98" height="138" rx="9" fill="#7a1f2b" stroke="#c9a24b" stroke-width="2"/>
    <rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="#c9a24b" stroke-width="1.2"/>
    <pattern id="dorso-pat" width="14" height="14" patternUnits="userSpaceOnUse">
      <path d="M7 0 L14 7 L7 14 L0 7 Z" fill="none" stroke="#c9a24b" stroke-width="0.9" opacity="0.55"/>
    </pattern>
    <rect x="11" y="11" width="78" height="118" rx="4" fill="url(#dorso-pat)"/>
    <circle cx="50" cy="70" r="14" fill="#2b1a10" stroke="#c9a24b" stroke-width="1.5"/>
    <text x="50" y="75" text-anchor="middle" font-size="14" fill="#c9a24b">★</text>
  </svg>`;
}

export function renderCarta(carta, { oculta = false, jugable = false, indice = 0 } = {}) {
  if (oculta) {
    return `<div class="w-16 h-24 sm:w-20 sm:h-28 rounded-lg shadow-md select-none" aria-label="Carta oculta">
      ${dibujarDorso()}
    </div>`;
  }
  const tag = jugable ? 'button' : 'div';
  const attrs = jugable
    ? `type="button" data-carta-indice="${indice}" aria-label="Jugar ${carta.valor} de ${carta.palo}"`
    : `aria-label="${carta.valor} de ${carta.palo}"`;
  const cls = jugable
    ? 'cursor-pointer hover:-translate-y-2 focus:outline-none focus:ring-2 focus:ring-[#c9a24b] transition-transform'
    : '';
  return `<${tag} ${attrs} class="w-16 h-24 sm:w-20 sm:h-28 rounded-lg shadow-md select-none p-0 bg-transparent border-0 ${cls}">
    ${dibujarCarta(carta.palo, carta.valor)}
  </${tag}>`;
}
